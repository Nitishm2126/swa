import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, nowIso } from '@/lib/db/d1';
import { updateEnquirySchema } from '@/lib/validation';

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { results } = await db
    .prepare('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 200')
    .all();

  return NextResponse.json({ ok: true, enquiries: results ?? [] });
}

export async function PATCH(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: { id?: string; status?: string; internal_notes?: string };
  try {
    body = (await request.json()) as { id?: string; status?: string; internal_notes?: string };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ ok: false, error: 'Missing enquiry ID.' }, { status: 400 });
  }

  const parsed = updateEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid enquiry update.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  await db
    .prepare(
      `UPDATE enquiries
       SET status = ?, internal_notes = ?, handled_by = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      parsed.data.status,
      parsed.data.internal_notes ?? null,
      guard.session.userId,
      nowIso(),
      body.id,
    )
    .run();

  const updated = await db.prepare('SELECT * FROM enquiries WHERE id = ?').bind(body.id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'UPDATE_ENQUIRY',
    entityType: 'enquiries',
    entityId: body.id,
    newValues: { status: parsed.data.status },
  });

  return NextResponse.json({ ok: true, enquiry: updated });
}
