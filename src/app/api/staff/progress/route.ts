import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { canAccessBatch } from '@/lib/auth/staff-scope';
import { getDb, newId } from '@/lib/db/d1';
import { createProgressSchema } from '@/lib/validation';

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
        `SELECT p.*, b.name AS batch_name, b.code AS batch_code, s.name AS subject_name
         FROM progress_updates p
         JOIN batches b ON b.id = p.batch_id
         JOIN subjects s ON s.id = p.subject_id
         ORDER BY p.taught_on DESC
         LIMIT 50`,
      )
    : db
        .prepare(
          `SELECT DISTINCT p.*, b.name AS batch_name, b.code AS batch_code, s.name AS subject_name
           FROM progress_updates p
           JOIN batches b ON b.id = p.batch_id
           JOIN subjects s ON s.id = p.subject_id
           JOIN staff_assignments sa ON sa.batch_id = p.batch_id AND sa.assigned_until IS NULL
           WHERE sa.staff_id = ?
           ORDER BY p.taught_on DESC
           LIMIT 50`,
        )
        .bind(guard.session.userId);

  const { results } = await stmt.all<Record<string, unknown>>();
  const updates = (results ?? []).map((r) => ({
    ...r,
    batches: { name: r.batch_name, code: r.batch_code },
    subjects: { name: r.subject_name },
  }));

  return NextResponse.json({ ok: true, updates });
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

  const parsed = createProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid progress update.' },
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

  const id = newId();
  try {
    await db
      .prepare(
        `INSERT INTO progress_updates
          (id, batch_id, subject_id, staff_id, taught_on, topic_covered,
           lesson_description, syllabus_percent, homework, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        parsed.data.batch_id,
        parsed.data.subject_id,
        guard.session.userId,
        parsed.data.taught_on,
        parsed.data.topic_covered,
        parsed.data.lesson_description || null,
        parsed.data.syllabus_percent ?? null,
        parsed.data.homework || null,
        parsed.data.remarks || null,
      )
      .run();
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const created = await db.prepare('SELECT * FROM progress_updates WHERE id = ?').bind(id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_PROGRESS_UPDATE',
    entityType: 'progress_updates',
    entityId: id,
    newValues: { topic_covered: parsed.data.topic_covered, taught_on: parsed.data.taught_on },
  });

  return NextResponse.json({ ok: true, update: created }, { status: 201 });
}
