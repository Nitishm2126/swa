import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { getRazorpayConfig, verifyRazorpayPaymentSignature } from '@/lib/security/razorpay';
import { z } from 'zod';

const verifySchema = z.object({
  razorpay_order_id: z.string().min(4).max(80),
  razorpay_payment_id: z.string().min(4).max(80),
  razorpay_signature: z.string().min(16).max(256),
});

async function grantOrderEntitlements(
  db: D1Database,
  order: { id: string; profile_id: string; material_id: string | null; package_id: string | null },
): Promise<string[]> {
  const grantedIds: string[] = [];
  const now = nowIso();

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
      grantedIds.push(mat.id);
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
        grantedIds.push(item.material_id);
      }
    }
  }
  return grantedIds;
}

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

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const order = await db
    .prepare('SELECT * FROM payment_orders WHERE razorpay_order_id = ? AND profile_id = ?')
    .bind(parsed.data.razorpay_order_id, guard.session.userId)
    .first<{
      id: string;
      profile_id: string;
      material_id: string | null;
      package_id: string | null;
      amount_paise: number;
      status: string;
    }>();

  if (!order) {
    return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
  }

  const existingTx = await db
    .prepare('SELECT id FROM payment_transactions WHERE razorpay_payment_id = ?')
    .bind(parsed.data.razorpay_payment_id)
    .first();

  if (!existingTx) {
    await db
      .prepare(
        `INSERT INTO payment_transactions
          (id, order_id, razorpay_payment_id, amount_paise, status, verified_via)
         VALUES (?, ?, ?, ?, 'captured', 'CALLBACK')`,
      )
      .bind(newId(), order.id, parsed.data.razorpay_payment_id, order.amount_paise)
      .run();
  }

  if (order.status !== 'PAID') {
    await db
      .prepare('UPDATE payment_orders SET status = ?, updated_at = ? WHERE id = ?')
      .bind('PAID', nowIso(), order.id)
      .run();
  }

  const grantedIds = await grantOrderEntitlements(db, order);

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
