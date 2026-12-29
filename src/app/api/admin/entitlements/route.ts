import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const grantEntitlementSchema = z
  .object({
    profile_id: z.string().min(1).optional(),
    username: z.string().trim().toLowerCase().min(2).optional(),
    material_id: z.string().min(1),
    source: z.enum(['MANUAL_WHATSAPP', 'FREE', 'ADMIN_GRANT']).default('MANUAL_WHATSAPP'),
    access_days: z.coerce.number().int().min(1).max(730).default(90),
    notes: z.string().trim().max(400).optional(),
  })
  .refine((d) => Boolean(d.profile_id || d.username), {
    message: 'Provide a username or profile_id.',
  });

const patchEntitlementSchema = z.object({
  entitlement_id: z.string().min(1),
  action: z.enum(['EXTEND', 'REVOKE']),
  extend_days: z.coerce.number().int().min(1).max(365).default(30),
  reason: z.string().trim().max(300).optional(),
});

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const { results } = await db
    .prepare(
      `SELECT e.*, p.username, p.full_name, m.title AS material_title
       FROM material_entitlements e
       JOIN profiles p ON p.id = e.profile_id
       JOIN materials m ON m.id = e.material_id
       ORDER BY e.granted_at DESC
       LIMIT 200`,
    )
    .all<Record<string, unknown>>();

  const entitlements = (results ?? []).map((r) => ({
    ...r,
    profiles: { username: r.username, full_name: r.full_name },
    materials: { title: r.material_title },
  }));

  return NextResponse.json({ ok: true, entitlements });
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

  const parsed = grantEntitlementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid entitlement.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  let profileId = parsed.data.profile_id ?? '';
  if (!profileId && parsed.data.username) {
    const profile = await db
      .prepare('SELECT id FROM profiles WHERE username = ?')
      .bind(parsed.data.username)
      .first<{ id: string }>();
    if (!profile) {
      return NextResponse.json(
        { ok: false, error: `No account found for @${parsed.data.username}.` },
        { status: 404 },
      );
    }
    profileId = profile.id;
  }

  const expiresAt = new Date(Date.now() + parsed.data.access_days * 86_400_000).toISOString();
  const id = newId();
  const now = nowIso();

  try {
    await db
      .prepare(
        `INSERT INTO material_entitlements
          (id, profile_id, material_id, source, status, granted_at, expires_at, granted_by, notes)
         VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?)
         ON CONFLICT(profile_id, material_id) DO UPDATE SET
           source = excluded.source,
           status = 'ACTIVE',
           granted_at = excluded.granted_at,
           expires_at = excluded.expires_at,
           granted_by = excluded.granted_by,
           revoked_at = NULL,
           revoke_reason = NULL,
           notes = excluded.notes`,
      )
      .bind(
        id,
        profileId,
        parsed.data.material_id,
        parsed.data.source,
        now,
        expiresAt,
        guard.session.userId,
        parsed.data.notes ?? null,
      )
      .run();
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const entitlement = await db
    .prepare('SELECT * FROM material_entitlements WHERE profile_id = ? AND material_id = ?')
    .bind(profileId, parsed.data.material_id)
    .first<{ id: string }>();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'GRANT_ENTITLEMENT',
    entityType: 'material_entitlements',
    entityId: entitlement?.id ?? id,
    newValues: { source: parsed.data.source, expires_at: expiresAt },
  });

  return NextResponse.json({ ok: true, entitlement }, { status: 201 });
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

  const parsed = patchEntitlementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid action.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const existing = await db
    .prepare('SELECT id, expires_at, status FROM material_entitlements WHERE id = ?')
    .bind(parsed.data.entitlement_id)
    .first<{ id: string; expires_at: string; status: string }>();
  if (!existing) {
    return NextResponse.json({ ok: false, error: 'Entitlement not found.' }, { status: 404 });
  }

  if (parsed.data.action === 'EXTEND') {
    const baseMs = Math.max(Date.now(), new Date(existing.expires_at).getTime());
    const nextExpires = new Date(baseMs + parsed.data.extend_days * 86_400_000).toISOString();
    await db
      .prepare("UPDATE material_entitlements SET status = 'ACTIVE', expires_at = ? WHERE id = ?")
      .bind(nextExpires, existing.id)
      .run();

    await recordAuditLog({
      actorId: guard.session.userId,
      action: 'EXTEND_ENTITLEMENT',
      entityType: 'material_entitlements',
      entityId: existing.id,
      oldValues: { expires_at: existing.expires_at },
      newValues: { expires_at: nextExpires },
    });
    return NextResponse.json({ ok: true, expires_at: nextExpires });
  }

  await db
    .prepare(
      "UPDATE material_entitlements SET status = 'REVOKED', revoked_at = ?, revoke_reason = ? WHERE id = ?",
    )
    .bind(nowIso(), parsed.data.reason ?? 'Revoked by Admin', existing.id)
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'REVOKE_ENTITLEMENT',
    entityType: 'material_entitlements',
    entityId: existing.id,
    oldValues: { status: existing.status },
    newValues: { status: 'REVOKED' },
  });

  return NextResponse.json({ ok: true });
}
