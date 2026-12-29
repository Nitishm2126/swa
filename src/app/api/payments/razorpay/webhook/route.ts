import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { getRazorpayConfig, verifyRazorpayWebhookSignature } from '@/lib/security/razorpay';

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

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const order = await db
    .prepare('SELECT * FROM payment_orders WHERE razorpay_order_id = ?')
    .bind(payment.order_id)
    .first<{
      id: string;
      profile_id: string;
      material_id: string | null;
      package_id: string | null;
      amount_paise: number;
      status: string;
    }>();

  if (!order) {
    return NextResponse.json({ ok: true, ignored: 'order_not_found' });
  }

  const existingTx = await db
    .prepare('SELECT id FROM payment_transactions WHERE razorpay_payment_id = ?')
    .bind(payment.id)
    .first();

  if (!existingTx) {
    await db
      .prepare(
        `INSERT INTO payment_transactions
          (id, order_id, razorpay_payment_id, amount_paise, status, raw_method, verified_via)
         VALUES (?, ?, ?, ?, ?, ?, 'WEBHOOK')`,
      )
      .bind(
        newId(),
        order.id,
        payment.id,
        payment.amount ?? order.amount_paise,
        payment.status ?? 'captured',
        payment.method ?? null,
      )
      .run();
  }

  const now = nowIso();
  if (order.status !== 'PAID') {
    await db
      .prepare('UPDATE payment_orders SET status = ?, updated_at = ? WHERE id = ?')
      .bind('PAID', now, order.id)
      .run();
  }

  if (order.material_id) {
    const mat = await db
      .prepare('SELECT id, default_access_days FROM materials WHERE id = ?')
      .bind(order.material_id)
      .first<{ id: string; default_access_days: number }>();
    if (mat) {
      const expiresAt = new Date(Date.now() + mat.default_access_days * 86_400_000).toISOString();
      await db
        .prepare(
          `INSERT INTO material_entitlements
            (id, profile_id, material_id, source, order_id, status, granted_at, expires_at)
           VALUES (?, ?, ?, 'RAZORPAY', ?, 'ACTIVE', ?, ?)
           ON CONFLICT(profile_id, material_id) DO UPDATE SET
             source = 'RAZORPAY', order_id = excluded.order_id, status = 'ACTIVE',
             granted_at = excluded.granted_at, expires_at = excluded.expires_at,
             revoked_at = NULL, revoke_reason = NULL`,
        )
        .bind(newId(), order.profile_id, mat.id, order.id, now, expiresAt)
        .run();
    }
  } else if (order.package_id) {
    const [pkg, matsRes] = await Promise.all([
      db
        .prepare('SELECT id, default_access_days FROM material_packages WHERE id = ?')
        .bind(order.package_id)
        .first<{ id: string; default_access_days: number }>(),
      db
        .prepare('SELECT material_id FROM package_materials WHERE package_id = ?')
        .bind(order.package_id)
        .all<{ material_id: string }>(),
    ]);
    if (pkg && matsRes.results) {
      const expiresAt = new Date(Date.now() + pkg.default_access_days * 86_400_000).toISOString();
      for (const item of matsRes.results) {
        await db
          .prepare(
            `INSERT INTO material_entitlements
              (id, profile_id, material_id, source, order_id, status, granted_at, expires_at)
             VALUES (?, ?, ?, 'RAZORPAY', ?, 'ACTIVE', ?, ?)
             ON CONFLICT(profile_id, material_id) DO UPDATE SET
               source = 'RAZORPAY', order_id = excluded.order_id, status = 'ACTIVE',
               granted_at = excluded.granted_at, expires_at = excluded.expires_at,
               revoked_at = NULL, revoke_reason = NULL`,
          )
          .bind(newId(), order.profile_id, item.material_id, order.id, now, expiresAt)
          .run();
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
