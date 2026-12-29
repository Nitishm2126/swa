import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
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

  const { results } = await db
    .prepare(
      `SELECT m.id, m.max_marks, m.obtained_marks, m.verification_status, m.created_at,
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
    .all<Record<string, unknown>>();

  const pending = (results ?? []).map((r) => ({
    id: r.id,
    max_marks: r.max_marks,
    obtained_marks: r.obtained_marks,
    verification_status: r.verification_status,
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
