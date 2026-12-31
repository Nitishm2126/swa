import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessBatch } from '@/lib/auth/staff-scope';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { saveAttendanceRosterSchema } from '@/lib/validation';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: sessionId } = await context.params;
  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const sessionRow = await db
    .prepare(
      `SELECT s.id, s.batch_id, s.subject_id, s.starts_at, s.ends_at, s.status,
              b.name AS batch_name, b.code AS batch_code, sub.name AS subject_name
       FROM sessions s
       JOIN batches b ON b.id = s.batch_id
       JOIN subjects sub ON sub.id = s.subject_id
       WHERE s.id = ?`,
    )
    .bind(sessionId)
    .first<Record<string, unknown>>();

  if (!sessionRow) {
    return NextResponse.json({ ok: false, error: 'Session not found.' }, { status: 404 });
  }

  const allowedGet = await canAccessBatch(
    db,
    guard.session.userId,
    guard.session.profile.role,
    String(sessionRow.batch_id),
  );
  if (!allowedGet) {
    return NextResponse.json({ ok: false, error: 'Batch not assigned to you.' }, { status: 403 });
  }

  const [rosterRes, attRes] = await Promise.all([
    db
      .prepare(
        `SELECT be.student_id, st.admission_no, st.parent_phone, p.full_name, p.username, p.phone
         FROM batch_enrollments be
         JOIN students st ON st.profile_id = be.student_id
         JOIN profiles p ON p.id = be.student_id
         WHERE be.batch_id = ? AND be.left_at IS NULL
         ORDER BY st.admission_no`,
      )
      .bind(String(sessionRow.batch_id))
      .all<{
        student_id: string;
        admission_no: string;
        parent_phone: string;
        full_name: string;
        username: string;
        phone: string | null;
      }>(),
    db
      .prepare('SELECT student_id, status FROM attendance_records WHERE session_id = ?')
      .bind(sessionId)
      .all<{ student_id: string; status: string }>(),
  ]);

  const statusByStudent = new Map((attRes.results ?? []).map((r) => [r.student_id, r.status]));
  const roster = (rosterRes.results ?? []).map((r) => ({
    student_id: r.student_id,
    admission_no: r.admission_no,
    full_name: r.full_name,
    username: r.username,
    parent_phone: r.parent_phone,
    status: statusByStudent.get(r.student_id) ?? 'PRESENT',
  }));

  return NextResponse.json({
    ok: true,
    session: {
      ...sessionRow,
      batches: { name: sessionRow.batch_name, code: sessionRow.batch_code },
      subjects: { name: sessionRow.subject_name },
    },
    roster,
  });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: sessionId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = saveAttendanceRosterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid attendance entries.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const sessionRow = await db
    .prepare('SELECT id, batch_id, subject_id FROM sessions WHERE id = ?')
    .bind(sessionId)
    .first<{ id: string; batch_id: string; subject_id: string }>();

  if (!sessionRow) {
    return NextResponse.json({ ok: false, error: 'Session not found.' }, { status: 404 });
  }

  const allowedPost = await canAccessBatch(
    db,
    guard.session.userId,
    guard.session.profile.role,
    sessionRow.batch_id,
  );
  if (!allowedPost) {
    return NextResponse.json({ ok: false, error: 'Batch not assigned to you.' }, { status: 403 });
  }

  const { results: enrolledRows } = await db
    .prepare('SELECT student_id FROM batch_enrollments WHERE batch_id = ? AND left_at IS NULL')
    .bind(sessionRow.batch_id)
    .all<{ student_id: string }>();
  const enrolledSet = new Set((enrolledRows ?? []).map((r) => r.student_id));
  const invalidStudent = parsed.data.entries.find((e) => !enrolledSet.has(e.student_id));
  if (invalidStudent) {
    return NextResponse.json(
      { ok: false, error: 'One or more students are not actively enrolled in this batch.' },
      { status: 403 },
    );
  }

  const now = nowIso();
  const statements = parsed.data.entries.map((entry) =>
    db
      .prepare(
        `INSERT INTO attendance_records
          (id, session_id, student_id, batch_id, subject_id, status, recorded_by, recorded_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(session_id, student_id) DO UPDATE SET
           status = excluded.status,
           recorded_by = excluded.recorded_by,
           updated_at = excluded.updated_at`,
      )
      .bind(
        newId(),
        sessionRow.id,
        entry.student_id,
        sessionRow.batch_id,
        sessionRow.subject_id,
        entry.status,
        guard.session.userId,
        now,
        now,
      ),
  );

  await db.batch(statements);

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'SAVE_ATTENDANCE_ROSTER',
    entityType: 'sessions',
    entityId: sessionId,
    newValues: { count: parsed.data.entries.length },
  });

  return NextResponse.json({ ok: true, savedCount: parsed.data.entries.length });
}

export const PUT = POST;
