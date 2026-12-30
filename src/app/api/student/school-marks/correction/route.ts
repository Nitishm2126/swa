import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessStudent } from '@/lib/auth/staff-scope';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const requestSchema = z.object({
  mark_id: z.string().min(1),
  requested_marks: z.coerce.number().min(0).max(1000),
  reason: z.string().trim().min(5).max(500),
});

const resolveSchema = z.object({
  request_id: z.string().min(1),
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

  const sql =
    guard.session.profile.role === 'ADMIN'
      ? `SELECT cr.*, m.obtained_marks, m.max_marks, e.title AS exam_title,
                st.admission_no, p.full_name AS student_name
         FROM mark_correction_requests cr
         JOIN student_marks m ON m.id = cr.mark_id
         JOIN examinations e ON e.id = m.examination_id
         JOIN students st ON st.profile_id = cr.student_id
         JOIN profiles p ON p.id = cr.student_id
         WHERE cr.status = 'PENDING'
         ORDER BY cr.created_at ASC`
      : `SELECT DISTINCT cr.*, m.obtained_marks, m.max_marks, e.title AS exam_title,
                st.admission_no, p.full_name AS student_name
         FROM mark_correction_requests cr
         JOIN student_marks m ON m.id = cr.mark_id
         JOIN examinations e ON e.id = m.examination_id
         JOIN students st ON st.profile_id = cr.student_id
         JOIN profiles p ON p.id = cr.student_id
         JOIN batch_enrollments be ON be.student_id = cr.student_id AND be.left_at IS NULL
         JOIN staff_assignments sa ON sa.batch_id = be.batch_id AND sa.assigned_until IS NULL
         WHERE cr.status = 'PENDING' AND sa.staff_id = ?
         ORDER BY cr.created_at ASC`;

  const stmt =
    guard.session.profile.role === 'ADMIN'
      ? db.prepare(sql)
      : db.prepare(sql).bind(guard.session.userId);
  const { results } = await stmt.all();

  return NextResponse.json({ ok: true, requests: results ?? [] });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid correction request.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const mark = await db
    .prepare(
      'SELECT id, max_marks, verification_status FROM student_marks WHERE id = ? AND student_id = ?',
    )
    .bind(parsed.data.mark_id, guard.session.userId)
    .first<{ id: string; max_marks: number; verification_status: string }>();

  if (!mark) {
    return NextResponse.json({ ok: false, error: 'Mark record not found.' }, { status: 404 });
  }
  if (parsed.data.requested_marks > mark.max_marks) {
    return NextResponse.json(
      { ok: false, error: `Requested marks cannot exceed ${mark.max_marks}.` },
      { status: 400 },
    );
  }

  const id = newId();
  await db
    .prepare(
      `INSERT INTO mark_correction_requests (id, mark_id, student_id, requested_marks, reason, status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`,
    )
    .bind(id, mark.id, guard.session.userId, parsed.data.requested_marks, parsed.data.reason)
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'REQUEST_MARK_CORRECTION',
    entityType: 'student_marks',
    entityId: mark.id,
    newValues: { requested_marks: parsed.data.requested_marks, reason: parsed.data.reason },
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = resolveSchema.safeParse(body);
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

  const reqRow = await db
    .prepare(
      'SELECT id, mark_id, student_id, requested_marks FROM mark_correction_requests WHERE id = ?',
    )
    .bind(parsed.data.request_id)
    .first<{ id: string; mark_id: string; student_id: string; requested_marks: number }>();

  if (!reqRow) {
    return NextResponse.json(
      { ok: false, error: 'Correction request not found.' },
      { status: 404 },
    );
  }

  const allowed = await canAccessStudent(
    db,
    guard.session.userId,
    guard.session.profile.role,
    reqRow.student_id,
  );
  if (!allowed) {
    return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
  }

  const now = nowIso();
  const statements = [
    db
      .prepare(
        `UPDATE mark_correction_requests
         SET status = ?, resolved_by = ?, resolved_comment = ?, resolved_at = ?
         WHERE id = ?`,
      )
      .bind(
        parsed.data.decision,
        guard.session.userId,
        parsed.data.comment ?? null,
        now,
        reqRow.id,
      ),
  ];

  if (parsed.data.decision === 'APPROVED') {
    statements.push(
      db
        .prepare(
          "UPDATE student_marks SET obtained_marks = ?, verification_status = 'APPROVED', updated_at = ? WHERE id = ?",
        )
        .bind(reqRow.requested_marks, now, reqRow.mark_id),
    );
  }

  await db.batch(statements);

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'RESOLVE_MARK_CORRECTION',
    entityType: 'mark_correction_requests',
    entityId: reqRow.id,
    newValues: {
      decision: parsed.data.decision,
      requested_marks: reqRow.requested_marks,
    },
  });

  return NextResponse.json({ ok: true });
}
