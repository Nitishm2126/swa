import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessBatch } from '@/lib/auth/staff-scope';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const saveMarksSchema = z.object({
  entries: z
    .array(
      z.object({
        student_id: z.string().min(1),
        is_absent: z.boolean(),
        obtained_marks: z.coerce.number().min(0).max(1000).nullable(),
      }),
    )
    .min(1),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: examId } = await context.params;
  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const exam = await db
    .prepare('SELECT id, title, max_marks, batch_id FROM examinations WHERE id = ?')
    .bind(examId)
    .first<{ id: string; title: string; max_marks: number; batch_id: string | null }>();
  if (!exam) {
    return NextResponse.json({ ok: false, error: 'Exam not found.' }, { status: 404 });
  }

  const allowedGet = await canAccessBatch(
    db,
    guard.session.userId,
    guard.session.profile.role,
    exam.batch_id,
  );
  if (!allowedGet) {
    return NextResponse.json({ ok: false, error: 'Batch not assigned to you.' }, { status: 403 });
  }

  const [marksRes, rosterRes] = await Promise.all([
    db
      .prepare(
        `SELECT m.student_id, m.obtained_marks, m.is_absent, st.admission_no, p.full_name
         FROM student_marks m
         JOIN students st ON st.profile_id = m.student_id
         JOIN profiles p ON p.id = m.student_id
         WHERE m.examination_id = ?`,
      )
      .bind(examId)
      .all<{
        student_id: string;
        obtained_marks: number | null;
        is_absent: number;
        admission_no: string;
        full_name: string;
      }>(),
    exam.batch_id
      ? db
          .prepare(
            `SELECT be.student_id, st.admission_no, p.full_name
             FROM batch_enrollments be
             JOIN students st ON st.profile_id = be.student_id
             JOIN profiles p ON p.id = be.student_id
             WHERE be.batch_id = ? AND be.left_at IS NULL`,
          )
          .bind(exam.batch_id)
          .all<{ student_id: string; admission_no: string; full_name: string }>()
      : Promise.resolve({ results: [] }),
  ]);

  const marks = (marksRes.results ?? []).map((m) => ({
    student_id: m.student_id,
    obtained_marks: m.obtained_marks,
    is_absent: Boolean(m.is_absent),
    students: { admission_no: m.admission_no, profiles: { full_name: m.full_name } },
  }));

  const roster = (rosterRes.results ?? []).map((r) => ({
    student_id: r.student_id,
    students: { admission_no: r.admission_no, profiles: { full_name: r.full_name } },
  }));

  return NextResponse.json({ ok: true, exam, marks, roster });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: examId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = saveMarksSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid marks payload.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const exam = await db
    .prepare('SELECT id, max_marks, batch_id FROM examinations WHERE id = ?')
    .bind(examId)
    .first<{ id: string; max_marks: number; batch_id: string | null }>();
  if (!exam) {
    return NextResponse.json({ ok: false, error: 'Exam not found.' }, { status: 404 });
  }

  const allowedPost = await canAccessBatch(
    db,
    guard.session.userId,
    guard.session.profile.role,
    exam.batch_id,
  );
  if (!allowedPost) {
    return NextResponse.json({ ok: false, error: 'Batch not assigned to you.' }, { status: 403 });
  }

  if (exam.batch_id) {
    const { results: enrolledRows } = await db
      .prepare('SELECT student_id FROM batch_enrollments WHERE batch_id = ? AND left_at IS NULL')
      .bind(exam.batch_id)
      .all<{ student_id: string }>();
    const enrolledSet = new Set((enrolledRows ?? []).map((r) => r.student_id));
    if (parsed.data.entries.some((e) => !enrolledSet.has(e.student_id))) {
      return NextResponse.json(
        { ok: false, error: 'One or more students are not actively enrolled in this batch.' },
        { status: 403 },
      );
    }
  }

  for (const entry of parsed.data.entries) {
    if (!entry.is_absent && entry.obtained_marks === null) {
      return NextResponse.json(
        { ok: false, error: 'Enter marks or mark the student as absent.' },
        { status: 400 },
      );
    }
    if (
      !entry.is_absent &&
      entry.obtained_marks !== null &&
      (entry.obtained_marks < 0 || entry.obtained_marks > exam.max_marks)
    ) {
      return NextResponse.json(
        { ok: false, error: `Obtained marks must be between 0 and ${exam.max_marks}.` },
        { status: 400 },
      );
    }
  }

  const now = nowIso();
  const statements = parsed.data.entries.map((entry) =>
    db
      .prepare(
        `INSERT INTO student_marks
          (id, examination_id, student_id, origin, max_marks, obtained_marks, is_absent,
           verification_status, entered_by, updated_at)
         VALUES (?, ?, ?, 'TUITION', ?, ?, ?, 'APPROVED', ?, ?)
         ON CONFLICT(examination_id, student_id) DO UPDATE SET
           obtained_marks = excluded.obtained_marks,
           is_absent = excluded.is_absent,
           entered_by = excluded.entered_by,
           updated_at = excluded.updated_at`,
      )
      .bind(
        newId(),
        examId,
        entry.student_id,
        exam.max_marks,
        entry.is_absent ? null : entry.obtained_marks,
        entry.is_absent ? 1 : 0,
        guard.session.userId,
        now,
      ),
  );

  await db.batch(statements);

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'SAVE_TUITION_MARKS',
    entityType: 'examinations',
    entityId: examId,
    newValues: { count: statements.length },
  });

  return NextResponse.json({ ok: true, savedCount: statements.length });
}
