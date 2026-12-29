import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getRazorpayConfig, verifyRazorpayPaymentSignature } from '@/lib/security/razorpay';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { z } from 'zod';

const verifySchema = z.object({
  razorpay_order_id: z.string().min(4).max(80),
  razorpay_payment_id: z.string().min(4).max(80),
  razorpay_signature: z.string().min(16).max(256),
});

/**
 * Verifies Razorpay checkout callback HMAC signature and idempotently grants
 * time-limited material entitlements.
 */
export async function POST(request: Request) {
  const guard = await requireApiRole(['BUYER', 'STUDENT']);
  if (!guard.ok) return guard.response;

  const rzp = getRazorpayConfig();
  if (!rzp) {
    return NextResponse.json({ ok: false, error: 'Razorpay is not configured.' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid payment confirmation.' },
      { status: 400 },
    );
  }

  const valid = await verifyRazorpayPaymentSignature(
    parsed.data.razorpay_order_id,
    parsed.data.razorpay_payment_id,
    parsed.data.razorpay_signature,
    rzp.keySecret,
  );
  if (!valid) {
    return NextResponse.json({ ok: false, error: 'Invalid payment signature.' }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: order } = await admin
    .from('payment_orders')
    .select('*')
    .eq('razorpay_order_id', parsed.data.razorpay_order_id)
    .eq('profile_id', guard.session.userId)
    .single();

  if (!order) {
    return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
  }

  // Idempotent payment transaction insert
  const { data: existingTx } = await admin
    .from('payment_transactions')
    .select('id')
    .eq('razorpay_payment_id', parsed.data.razorpay_payment_id)
    .maybeSingle();

  if (!existingTx) {
    await admin.from('payment_transactions').insert({
      order_id: order.id,
      razorpay_payment_id: parsed.data.razorpay_payment_id,
      amount_paise: order.amount_paise,
      status: 'captured',
      verified_via: 'CALLBACK',
    });
  }

  if (order.status !== 'PAID') {
    await admin.from('payment_orders').update({ status: 'PAID' }).eq('id', order.id);
  }

  const grantedIds: string[] = [];
  if (order.material_id) {
    const { data: mat } = await admin
      .from('materials')
      .select('id, default_access_days')
      .eq('id', order.material_id)
      .single();
    if (mat) {
      const expiresAt = new Date(Date.now() + mat.default_access_days * 86_400_000).toISOString();
      await admin.from('material_entitlements').upsert(
        {
          profile_id: order.profile_id,
          material_id: mat.id,
          source: 'RAZORPAY',
          order_id: order.id,
          status: 'ACTIVE',
          expires_at: expiresAt,
          granted_at: new Date().toISOString(),
          revoked_at: null,
          revoke_reason: null,
        },
        { onConflict: 'profile_id,material_id' },
      );
      grantedIds.push(mat.id);
    }
  } else if (order.package_id) {
    const [{ data: pkg }, { data: pkgMats }] = await Promise.all([
      admin
        .from('material_packages')
        .select('id, default_access_days')
        .eq('id', order.package_id)
        .single(),
      admin.from('package_materials').select('material_id').eq('package_id', order.package_id),
    ]);
    if (pkg && pkgMats) {
      const expiresAt = new Date(Date.now() + pkg.default_access_days * 86_400_000).toISOString();
      for (const item of pkgMats) {
        await admin.from('material_entitlements').upsert(
          {
            profile_id: order.profile_id,
            material_id: item.material_id,
            source: 'RAZORPAY',
            order_id: order.id,
            status: 'ACTIVE',
            expires_at: expiresAt,
            granted_at: new Date().toISOString(),
            revoked_at: null,
            revoke_reason: null,
          },
          { onConflict: 'profile_id,material_id' },
        );
        grantedIds.push(item.material_id);
      }
    }
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'RAZORPAY_PAYMENT_VERIFIED',
    entityType: 'payment_orders',
    entityId: order.id,
    newValues: {
      payment_id: parsed.data.razorpay_payment_id,
      amount_paise: order.amount_paise,
      granted_materials: grantedIds,
    },
  });

  return NextResponse.json({ ok: true, orderId: order.id, grantedMaterials: grantedIds });
}
