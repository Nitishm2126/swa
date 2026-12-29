import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { createBatchSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN', 'STAFF']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { results } = await db
    .prepare(
      `SELECT b.*, br.code AS board_code, br.name AS board_name, ay.label AS academic_year_label
       FROM batches b
       JOIN boards br ON br.id = b.board_id
       JOIN academic_years ay ON ay.id = b.academic_year_id
       WHERE b.is_archived = 0
       ORDER BY b.grade, b.name`,
    )
    .all<Record<string, unknown>>();

  const batches = (results ?? []).map((r) => ({
    ...r,
    is_archived: Boolean(r.is_archived),
    boards: { code: r.board_code, name: r.board_name },
    academic_years: { label: r.academic_year_label },
  }));

  return NextResponse.json({ ok: true, batches });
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

  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Check batch details.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const [board, year] = await Promise.all([
    db
      .prepare('SELECT id FROM boards WHERE code = ?')
      .bind(parsed.data.board_code)
      .first<{ id: string }>(),
    db
      .prepare('SELECT id FROM academic_years WHERE is_current = 1 LIMIT 1')
      .first<{ id: string }>(),
  ]);

  if (!board || !year) {
    return NextResponse.json(
      { ok: false, error: 'Missing seeded board or current academic year.' },
      { status: 400 },
    );
  }

  const id = newId();
  try {
    await db
      .prepare(
        `INSERT INTO batches (id, code, name, grade, board_id, academic_year_id, capacity, schedule_summary)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        parsed.data.code,
        parsed.data.name,
        parsed.data.grade,
        board.id,
        year.id,
        parsed.data.capacity,
        parsed.data.schedule_summary,
      )
      .run();
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const created = await db.prepare('SELECT * FROM batches WHERE id = ?').bind(id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_BATCH',
    entityType: 'batches',
    entityId: id,
    newValues: parsed.data as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true, batch: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: { id?: string; name?: string; schedule_summary?: string; capacity?: number };
  try {
    body = (await request.json()) as {
      id?: string;
      name?: string;
      schedule_summary?: string;
      capacity?: number;
    };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ ok: false, error: 'Missing batch id.' }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const existing = await db.prepare('SELECT * FROM batches WHERE id = ?').bind(body.id).first<{
    name: string;
    schedule_summary: string | null;
    capacity: number;
  }>();
  if (!existing) {
    return NextResponse.json({ ok: false, error: 'Batch not found.' }, { status: 404 });
  }

  await db
    .prepare(
      'UPDATE batches SET name = ?, schedule_summary = ?, capacity = ?, updated_at = ? WHERE id = ?',
    )
    .bind(
      body.name ?? existing.name,
      body.schedule_summary ?? existing.schedule_summary,
      body.capacity ?? existing.capacity,
      nowIso(),
      body.id,
    )
    .run();

  const updated = await db.prepare('SELECT * FROM batches WHERE id = ?').bind(body.id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPDATE_BATCH',
    entityType: 'batches',
    entityId: body.id,
    newValues: {
      name: body.name ?? existing.name,
      schedule_summary: body.schedule_summary ?? existing.schedule_summary,
      capacity: body.capacity ?? existing.capacity,
    },
  });

  return NextResponse.json({ ok: true, batch: updated });
}
