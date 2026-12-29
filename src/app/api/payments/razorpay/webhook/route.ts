import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { getRazorpayConfig, verifyRazorpayWebhookSignature } from '@/lib/security/razorpay';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        status?: string;
        method?: string;
      };
    };
  };
}

/**
 * Razorpay Webhook handler — verifies raw body HMAC signature and idempotently
 * fulfills entitlements even if the buyer closed the browser before callback.
 */
export async function POST(request: Request) {
  const rzp = getRazorpayConfig();
  if (!rzp?.webhookSecret) {
    return NextResponse.json(
      { ok: false, error: 'Webhook secret not configured.' },
      { status: 503 },
    );
  }

  const signature = request.headers.get('x-razorpay-signature') ?? '';
  const rawBody = await request.text();

  const valid = await verifyRazorpayWebhookSignature(rawBody, signature, rzp.webhookSecret);
  if (!valid) {
    return NextResponse.json({ ok: false, error: 'Invalid webhook signature.' }, { status: 400 });
  }

  let eventData: RazorpayWebhookPayload;
  try {
    eventData = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed JSON body.' }, { status: 400 });
  }

  if (eventData.event !== 'payment.captured' && eventData.event !== 'order.paid') {
    return NextResponse.json({ ok: true, ignored: eventData.event ?? 'unknown' });
  }

  const payment = eventData.payload?.payment?.entity;
  if (!payment?.id || !payment.order_id) {
    return NextResponse.json({ ok: true, ignored: 'missing_payment_entity' });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: order } = await admin
    .from('payment_orders')
    .select('*')
    .eq('razorpay_order_id', payment.order_id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ ok: true, ignored: 'order_not_found' });
  }

  const { data: existingTx } = await admin
    .from('payment_transactions')
    .select('id')
    .eq('razorpay_payment_id', payment.id)
    .maybeSingle();

  if (!existingTx) {
    await admin.from('payment_transactions').insert({
      order_id: order.id,
      razorpay_payment_id: payment.id,
      amount_paise: payment.amount ?? order.amount_paise,
      status: payment.status ?? 'captured',
      raw_method: payment.method ?? null,
      verified_via: 'WEBHOOK',
    });
  }

  if (order.status !== 'PAID') {
    await admin.from('payment_orders').update({ status: 'PAID' }).eq('id', order.id);
  }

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
      }
    }
  }

  await recordAuditLog({
    actorId: null,
    action: 'RAZORPAY_WEBHOOK_FULFILLED',
    entityType: 'payment_orders',
    entityId: order.id,
    newValues: { event: eventData.event, payment_id: payment.id },
  });

  return NextResponse.json({ ok: true });
}
