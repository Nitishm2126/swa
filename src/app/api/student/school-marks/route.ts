import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId } from '@/lib/db/d1';
import { z } from 'zod';

const submitSchoolMarkSchema = z
  .object({
    exam_name: z.string().trim().min(2).max(120),
    subject_id: z.string().min(1),
    exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    max_marks: z.coerce.number().positive().max(1000),
    obtained_marks: z.coerce.number().min(0).max(1000),
  })
  .refine((d) => d.obtained_marks <= d.max_marks, {
    message: 'Obtained marks cannot exceed maximum marks.',
    path: ['obtained_marks'],
  });

export async function GET() {
  const guard = await requireApiRole(['STUDENT']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const [marksRes, subjectsRes] = await Promise.all([
    db
      .prepare(
        `SELECT m.id, m.max_marks, m.obtained_marks, m.verification_status, m.proof_storage_key, m.created_at,
                e.title AS exam_title, e.exam_date, s.name AS subject_name
         FROM student_marks m
         JOIN examinations e ON e.id = m.examination_id
         JOIN subjects s ON s.id = e.subject_id
         WHERE m.student_id = ? AND m.origin = 'SCHOOL'
         ORDER BY m.created_at DESC`,
      )
      .bind(guard.session.userId)
      .all<Record<string, unknown>>(),
    db.prepare('SELECT id, name FROM subjects WHERE is_active = 1 ORDER BY name').all(),
  ]);

  const marks = (marksRes.results ?? []).map((r) => ({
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
  }));

  return NextResponse.json({ ok: true, marks, subjects: subjectsRes.results ?? [] });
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

  const parsed = submitSchoolMarkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid school mark.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const year = await db
    .prepare('SELECT id FROM academic_years WHERE is_current = 1 LIMIT 1')
    .first<{ id: string }>();
  if (!year) {
    return NextResponse.json({ ok: false, error: 'No active academic year.' }, { status: 400 });
  }

  const examId = newId();
  const markId = newId();

  await db.batch([
    db
      .prepare(
        `INSERT INTO examinations
          (id, title, origin, academic_year_id, subject_id, exam_date, max_marks, is_published, created_by)
         VALUES (?, ?, 'SCHOOL', ?, ?, ?, ?, 0, ?)`,
      )
      .bind(
        examId,
        parsed.data.exam_name,
        year.id,
        parsed.data.subject_id,
        parsed.data.exam_date,
        parsed.data.max_marks,
        guard.session.userId,
      ),
    db
      .prepare(
        `INSERT INTO student_marks
          (id, examination_id, student_id, origin, max_marks, obtained_marks, is_absent,
           verification_status, entered_by)
         VALUES (?, ?, ?, 'SCHOOL', ?, ?, 0, 'PENDING', ?)`,
      )
      .bind(
        markId,
        examId,
        guard.session.userId,
        parsed.data.max_marks,
        parsed.data.obtained_marks,
        guard.session.userId,
      ),
  ]);

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'SUBMIT_SCHOOL_MARK',
    entityType: 'student_marks',
    entityId: markId,
    newValues: {
      exam_name: parsed.data.exam_name,
      obtained_marks: parsed.data.obtained_marks,
      max_marks: parsed.data.max_marks,
    },
  });

  return NextResponse.json({ ok: true, markId }, { status: 201 });
}
