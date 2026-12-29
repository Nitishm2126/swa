import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { z } from 'zod';

const grantSchema = z.object({
  username: z.string().trim().toLowerCase().min(3),
  material_id: z.string().uuid(),
  source: z.enum(['MANUAL_WHATSAPP', 'FREE', 'ADMIN_GRANT']).default('MANUAL_WHATSAPP'),
  access_days: z.coerce.number().int().min(1).max(730),
  notes: z.string().trim().max(300).optional(),
});

const patchSchema = z.object({
  entitlement_id: z.string().uuid(),
  action: z.enum(['EXTEND', 'REVOKE']),
  extend_days: z.coerce.number().int().min(1).max(365).optional(),
  revoke_reason: z.string().trim().max(300).optional(),
});

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await admin
    .from('material_entitlements')
    .select('*, profiles(username, full_name, role), materials(title, slug)')
    .order('granted_at', { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, entitlements: data ?? [] });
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

  const parsed = grantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid entitlement payload.' },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: user } = await admin
    .from('profiles')
    .select('id, username')
    .eq('username', parsed.data.username)
    .single();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: `No account found with username @${parsed.data.username}.` },
      { status: 404 },
    );
  }

  const expiresAt = new Date(Date.now() + parsed.data.access_days * 86_400_000).toISOString();
  const { data, error } = await admin
    .from('material_entitlements')
    .upsert(
      {
        profile_id: user.id,
        material_id: parsed.data.material_id,
        source: parsed.data.source,
        status: 'ACTIVE',
        granted_at: new Date().toISOString(),
        expires_at: expiresAt,
        granted_by: guard.session.userId,
        revoked_at: null,
        revoke_reason: null,
        notes: parsed.data.notes ?? null,
      },
      { onConflict: 'profile_id,material_id' },
    )
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'GRANT_MATERIAL_ENTITLEMENT',
    entityType: 'material_entitlements',
    entityId: data.id,
    newValues: { username: user.username, source: parsed.data.source, expires_at: expiresAt },
  });

  return NextResponse.json({ ok: true, entitlement: data }, { status: 201 });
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

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid update payload.' }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: existing } = await admin
    .from('material_entitlements')
    .select('*')
    .eq('id', parsed.data.entitlement_id)
    .single();
  if (!existing) {
    return NextResponse.json({ ok: false, error: 'Entitlement not found.' }, { status: 404 });
  }

  if (parsed.data.action === 'REVOKE') {
    const { data, error } = await admin
      .from('material_entitlements')
      .update({
        status: 'REVOKED',
        revoked_at: new Date().toISOString(),
        revoke_reason: parsed.data.revoke_reason ?? 'Revoked by admin',
      })
      .eq('id', existing.id)
      .select('*')
      .single();
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });

    await recordAuditLog({
      actorId: guard.session.userId,
      action: 'REVOKE_MATERIAL_ENTITLEMENT',
      entityType: 'material_entitlements',
      entityId: existing.id,
      newValues: { status: 'REVOKED', reason: parsed.data.revoke_reason ?? null },
    });
    return NextResponse.json({ ok: true, entitlement: data });
  }

  const baseMs = Math.max(Date.now(), new Date(existing.expires_at).getTime());
  const nextExpiry = new Date(baseMs + (parsed.data.extend_days ?? 30) * 86_400_000).toISOString();
  const { data, error } = await admin
    .from('material_entitlements')
    .update({ status: 'ACTIVE', expires_at: nextExpiry })
    .eq('id', existing.id)
    .select('*')
    .single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'EXTEND_MATERIAL_ENTITLEMENT',
    entityType: 'material_entitlements',
    entityId: existing.id,
    newValues: { expires_at: nextExpiry },
  });
  return NextResponse.json({ ok: true, entitlement: data });
}
