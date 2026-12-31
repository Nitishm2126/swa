import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, nowIso } from '@/lib/db/d1';
import { academySettingsSchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN', 'STAFF']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const data = await db.prepare('SELECT * FROM academy_settings WHERE id = 1').first();
  return NextResponse.json({ ok: true, settings: data });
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

  const parsed = academySettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Check your settings fields.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const oldValues = await db
    .prepare('SELECT * FROM academy_settings WHERE id = 1')
    .first<Record<string, unknown>>();

  const d = parsed.data;
  await db
    .prepare(
      `UPDATE academy_settings
       SET academy_name = ?, founder_signatory = ?, address_line1 = ?, address_line2 = ?,
           phone = ?, default_staff_cutoff_time = ?, default_batch_timing = ?,
           receipt_footer_note = ?, updated_at = ?
       WHERE id = 1`,
    )
    .bind(
      d.academy_name,
      d.founder_signatory,
      d.address_line1,
      d.address_line2,
      d.phone,
      d.default_staff_cutoff_time,
      d.default_batch_timing,
      d.receipt_footer_note,
      nowIso(),
    )
    .run();

  const updated = await db.prepare('SELECT * FROM academy_settings WHERE id = 1').first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPDATE_ACADEMY_SETTINGS',
    entityType: 'academy_settings',
    entityId: '1',
    oldValues: oldValues ?? null,
    newValues: d as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true, settings: updated });
}

export const PUT = PATCH;
