import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { createSessionSchema } from '@/lib/validation';
import { z } from 'zod';

const patchSessionSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED']),
  status_note: z.string().trim().max(300).optional(),
  room: z.string().trim().max(60).optional(),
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
      ? `SELECT s.*, b.name AS batch_name, b.code AS batch_code, sub.name AS subject_name,
                p.full_name AS staff_name
         FROM sessions s
         JOIN batches b ON b.id = s.batch_id
         JOIN subjects sub ON sub.id = s.subject_id
         JOIN profiles p ON p.id = s.staff_id
         ORDER BY s.starts_at DESC
         LIMIT 60`
      : `SELECT s.*, b.name AS batch_name, b.code AS batch_code, sub.name AS subject_name,
                p.full_name AS staff_name
         FROM sessions s
         JOIN batches b ON b.id = s.batch_id
         JOIN subjects sub ON sub.id = s.subject_id
         JOIN profiles p ON p.id = s.staff_id
         WHERE s.staff_id = ?
         ORDER BY s.starts_at DESC
         LIMIT 60`;

  const stmt =
    guard.session.profile.role === 'ADMIN'
      ? db.prepare(sql)
      : db.prepare(sql).bind(guard.session.userId);

  const { results } = await stmt.all<Record<string, unknown>>();
  const sessions = (results ?? []).map((r) => ({
    ...r,
    batches: { name: r.batch_name, code: r.batch_code },
    subjects: { name: r.subject_name },
    staff_name: r.staff_name,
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

  const startMs = new Date(parsed.data.starts_at).getTime();
  const endMs = new Date(parsed.data.ends_at).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return NextResponse.json(
      { ok: false, error: 'End time must be after start time.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const weeks = parsed.data.repeat_weeks ?? 1;
  const weekMs = 7 * 24 * 3_600_000;
  const toInsert: Array<{ id: string; startsIso: string; endsIso: string }> = [];
  const skippedWeeks: number[] = [];

  for (let w = 0; w < weeks; w++) {
    const startsIso = new Date(startMs + w * weekMs).toISOString();
    const endsIso = new Date(endMs + w * weekMs).toISOString();

    const staffConflict = await db
      .prepare(
        `SELECT id FROM sessions
         WHERE staff_id = ? AND status != 'CANCELLED'
           AND starts_at < ? AND ends_at > ?
         LIMIT 1`,
      )
      .bind(parsed.data.staff_id, endsIso, startsIso)
      .first();

    const roomConflict = parsed.data.room
      ? await db
          .prepare(
            `SELECT id FROM sessions
             WHERE room = ? AND status != 'CANCELLED'
               AND starts_at < ? AND ends_at > ?
             LIMIT 1`,
          )
          .bind(parsed.data.room, endsIso, startsIso)
          .first()
      : null;

    if (staffConflict || roomConflict) {
      if (weeks === 1) {
        return NextResponse.json(
          {
            ok: false,
            error: staffConflict
              ? 'This faculty member already has an overlapping session.'
              : `Room "${parsed.data.room}" is already booked for that time slot.`,
          },
          { status: 409 },
        );
      }
      skippedWeeks.push(w + 1);
      continue;
    }

    toInsert.push({ id: newId(), startsIso, endsIso });
  }

  if (toInsert.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'All requested weeks have staff or room conflicts.' },
      { status: 409 },
    );
  }

  try {
    await db.batch(
      toInsert.map((slot) =>
        db
          .prepare(
            `INSERT INTO sessions (id, batch_id, subject_id, staff_id, starts_at, ends_at, room, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            slot.id,
            parsed.data.batch_id,
            parsed.data.subject_id,
            parsed.data.staff_id,
            slot.startsIso,
            slot.endsIso,
            parsed.data.room || null,
            guard.session.userId,
          ),
      ),
    );
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const created = await db
    .prepare('SELECT * FROM sessions WHERE id = ?')
    .bind(toInsert[0]!.id)
    .first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: weeks > 1 ? 'CREATE_RECURRING_SESSIONS' : 'CREATE_SESSION',
    entityType: 'sessions',
    entityId: toInsert[0]!.id,
    newValues: {
      batch_id: parsed.data.batch_id,
      subject_id: parsed.data.subject_id,
      staff_id: parsed.data.staff_id,
      created_count: toInsert.length,
      skipped_weeks: skippedWeeks,
    },
  });

  return NextResponse.json(
    { ok: true, session: created, createdCount: toInsert.length, skippedWeeks },
    { status: 201 },
  );
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = patchSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid session update.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  await db
    .prepare(
      'UPDATE sessions SET status = ?, status_note = ?, room = COALESCE(?, room), updated_at = ? WHERE id = ?',
    )
    .bind(
      parsed.data.status,
      parsed.data.status_note ?? null,
      parsed.data.room ?? null,
      nowIso(),
      parsed.data.id,
    )
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPDATE_SESSION_STATUS',
    entityType: 'sessions',
    entityId: parsed.data.id,
    newValues: { status: parsed.data.status, status_note: parsed.data.status_note ?? null },
  });

  return NextResponse.json({ ok: true });
}
