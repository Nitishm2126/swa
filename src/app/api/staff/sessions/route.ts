import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId } from '@/lib/db/d1';
import { createSessionSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['STAFF', 'ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const sql =
    guard.session.profile.role === 'ADMIN'
      ? `SELECT s.*, b.name AS batch_name, b.code AS batch_code, sub.name AS subject_name
         FROM sessions s
         JOIN batches b ON b.id = s.batch_id
         JOIN subjects sub ON sub.id = s.subject_id
         ORDER BY s.starts_at DESC
         LIMIT 50`
      : `SELECT s.*, b.name AS batch_name, b.code AS batch_code, sub.name AS subject_name
         FROM sessions s
         JOIN batches b ON b.id = s.batch_id
         JOIN subjects sub ON sub.id = s.subject_id
         WHERE s.staff_id = ?
         ORDER BY s.starts_at DESC
         LIMIT 50`;

  const stmt =
    guard.session.profile.role === 'ADMIN'
      ? db.prepare(sql)
      : db.prepare(sql).bind(guard.session.userId);

  const { results } = await stmt.all<Record<string, unknown>>();
  const sessions = (results ?? []).map((r) => ({
    ...r,
    batches: { name: r.batch_name, code: r.batch_code },
    subjects: { name: r.subject_name },
  }));

  return NextResponse.json({ ok: true, sessions });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid session fields.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const id = newId();
  try {
    await db
      .prepare(
        `INSERT INTO sessions (id, batch_id, subject_id, staff_id, starts_at, ends_at, room, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        parsed.data.batch_id,
        parsed.data.subject_id,
        parsed.data.staff_id,
        parsed.data.starts_at,
        parsed.data.ends_at,
        parsed.data.room || null,
        guard.session.userId,
      )
      .run();
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const created = await db.prepare('SELECT * FROM sessions WHERE id = ?').bind(id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_SESSION',
    entityType: 'sessions',
    entityId: id,
    newValues: parsed.data as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true, session: created }, { status: 201 });
}
