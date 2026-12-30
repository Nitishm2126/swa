import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessStudent } from '@/lib/auth/staff-scope';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const verifySchema = z.object({
  mark_id: z.string().min(1),
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().trim().max(400).optional(),
});

export async function GET() {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const isAdmin = guard.session.profile.role === 'ADMIN';
  const stmt = isAdmin
    ? db.prepare(
        `SELECT m.id, m.max_marks, m.obtained_marks, m.verification_status, m.proof_storage_key, m.created_at,
                e.title AS exam_title, e.exam_date, s.name AS subject_name,
                st.admission_no, p.full_name AS student_name
         FROM student_marks m
         JOIN examinations e ON e.id = m.examination_id
         JOIN subjects s ON s.id = e.subject_id
         JOIN students st ON st.profile_id = m.student_id
         JOIN profiles p ON p.id = m.student_id
         WHERE m.origin = 'SCHOOL' AND m.verification_status = 'PENDING'
         ORDER BY m.created_at ASC`,
      )
    : db
        .prepare(
          `SELECT DISTINCT m.id, m.max_marks, m.obtained_marks, m.verification_status, m.proof_storage_key, m.created_at,
                  e.title AS exam_title, e.exam_date, s.name AS subject_name,
                  st.admission_no, p.full_name AS student_name
           FROM student_marks m
           JOIN examinations e ON e.id = m.examination_id
           JOIN subjects s ON s.id = e.subject_id
           JOIN students st ON st.profile_id = m.student_id
           JOIN profiles p ON p.id = m.student_id
           JOIN batch_enrollments be ON be.student_id = m.student_id AND be.left_at IS NULL
           JOIN staff_assignments sa ON sa.batch_id = be.batch_id AND sa.assigned_until IS NULL
           WHERE m.origin = 'SCHOOL' AND m.verification_status = 'PENDING' AND sa.staff_id = ?
           ORDER BY m.created_at ASC`,
        )
        .bind(guard.session.userId);

  const { results } = await stmt.all<Record<string, unknown>>();

  const pending = (results ?? []).map((r) => ({
    id: r.id,
    max_marks: r.max_marks,
    obtained_marks: r.obtained_marks,
    verification_status: r.verification_status,
    proof_storage_key: r.proof_storage_key ?? null,
    created_at: r.created_at,
    examinations: {
      title: r.exam_title,
      exam_date: r.exam_date,
      subjects: { name: r.subject_name },
    },
    students: {
      admission_no: r.admission_no,
      profiles: { full_name: r.student_name },
    },
  }));

  return NextResponse.json({ ok: true, pending });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid decision.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const markRow = await db
    .prepare('SELECT id, student_id FROM student_marks WHERE id = ?')
    .bind(parsed.data.mark_id)
    .first<{ id: string; student_id: string }>();
  if (!markRow) {
    return NextResponse.json({ ok: false, error: 'Mark record not found.' }, { status: 404 });
  }
  const allowed = await canAccessStudent(
    db,
    guard.session.userId,
    guard.session.profile.role,
    markRow.student_id,
  );
  if (!allowed) {
    return NextResponse.json(
      { ok: false, error: 'Student is not in your assigned batch.' },
      { status: 403 },
    );
  }

  await db.batch([
    db
      .prepare('UPDATE student_marks SET verification_status = ?, updated_at = ? WHERE id = ?')
      .bind(parsed.data.decision, nowIso(), parsed.data.mark_id),
    db
      .prepare(
        `INSERT INTO mark_verifications (id, mark_id, reviewer_id, decision, comment)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(
        newId(),
        parsed.data.mark_id,
        guard.session.userId,
        parsed.data.decision,
        parsed.data.comment ?? null,
      ),
  ]);

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'VERIFY_SCHOOL_MARK',
    entityType: 'student_marks',
    entityId: parsed.data.mark_id,
    newValues: { decision: parsed.data.decision, comment: parsed.data.comment ?? null },
  });

  return NextResponse.json({ ok: true });
}
