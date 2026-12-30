import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessBatch } from '@/lib/auth/staff-scope';
import { getDb, newId } from '@/lib/db/d1';
import { z } from 'zod';

const createExamSchema = z.object({
  title: z.string().trim().min(2).max(120),
  batch_id: z.string().min(1),
  subject_id: z.string().min(1),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  max_marks: z.coerce.number().positive().max(1000),
  pass_marks: z.coerce.number().min(0).max(1000).optional(),
  is_published: z.boolean().default(false),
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
        `SELECT e.*, b.name AS batch_name, b.code AS batch_code, s.name AS subject_name
         FROM examinations e
         LEFT JOIN batches b ON b.id = e.batch_id
         JOIN subjects s ON s.id = e.subject_id
         WHERE e.origin = 'TUITION'
         ORDER BY e.exam_date DESC
         LIMIT 50`,
      )
    : db
        .prepare(
          `SELECT DISTINCT e.*, b.name AS batch_name, b.code AS batch_code, s.name AS subject_name
           FROM examinations e
           LEFT JOIN batches b ON b.id = e.batch_id
           JOIN subjects s ON s.id = e.subject_id
           JOIN staff_assignments sa ON sa.batch_id = e.batch_id AND sa.assigned_until IS NULL
           WHERE e.origin = 'TUITION' AND sa.staff_id = ?
           ORDER BY e.exam_date DESC
           LIMIT 50`,
        )
        .bind(guard.session.userId);

  const { results } = await stmt.all<Record<string, unknown>>();

  const exams = (results ?? []).map((r) => ({
    ...r,
    is_published: Boolean(r.is_published),
    batches: r.batch_name ? { name: r.batch_name, code: r.batch_code } : null,
    subjects: { name: r.subject_name },
  }));

  return NextResponse.json({ ok: true, exams });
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

  const parsed = createExamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid exam payload.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const allowed = await canAccessBatch(
    db,
    guard.session.userId,
    guard.session.profile.role,
    parsed.data.batch_id,
  );
  if (!allowed) {
    return NextResponse.json({ ok: false, error: 'Batch not assigned to you.' }, { status: 403 });
  }

  const year = await db
    .prepare('SELECT id FROM academic_years WHERE is_current = 1 LIMIT 1')
    .first<{ id: string }>();
  if (!year) {
    return NextResponse.json(
      { ok: false, error: 'No current academic year found.' },
      { status: 400 },
    );
  }

  const id = newId();
  try {
    await db
      .prepare(
        `INSERT INTO examinations
          (id, title, origin, academic_year_id, batch_id, subject_id, exam_date,
           max_marks, pass_marks, is_published, created_by)
         VALUES (?, ?, 'TUITION', ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        parsed.data.title,
        year.id,
        parsed.data.batch_id,
        parsed.data.subject_id,
        parsed.data.exam_date,
        parsed.data.max_marks,
        parsed.data.pass_marks ?? null,
        parsed.data.is_published ? 1 : 0,
        guard.session.userId,
      )
      .run();
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const created = await db.prepare('SELECT * FROM examinations WHERE id = ?').bind(id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_TUITION_EXAM',
    entityType: 'examinations',
    entityId: id,
    newValues: parsed.data as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true, exam: created }, { status: 201 });
}
