import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { createRazorpayOrder, getRazorpayConfig } from '@/lib/security/razorpay';
import { z } from 'zod';

const createOrderSchema = z
  .object({
    material_id: z.string().min(1).optional(),
    package_id: z.string().min(1).optional(),
  })
  .refine((d) => (d.material_id ? 1 : 0) + (d.package_id ? 1 : 0) === 1, {
    message: 'Specify exactly one of material_id or package_id.',
  });

export async function POST(request: Request) {
  const guard = await requireApiRole(['BUYER', 'STUDENT']);
  if (!guard.ok) return guard.response;

  const rl = await checkRateLimit(`rzp-order:${guard.session.userId}`, 10, 900);
  if (!rl.ok) return rl.response;

  const rzp = getRazorpayConfig();
  if (!rzp) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Automated Razorpay checkout is not configured yet. Use WhatsApp checkout.',
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid order request.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  let amountPaise = 0;
  let title = '';
  if (parsed.data.material_id) {
    const mat = await db
      .prepare(
        'SELECT id, title, price_paise, is_free, is_published, is_archived FROM materials WHERE id = ?',
      )
      .bind(parsed.data.material_id)
      .first<{
        id: string;
        title: string;
        price_paise: number;
        is_free: number;
        is_published: number;
        is_archived: number;
      }>();
    if (!mat || !mat.is_published || mat.is_archived || mat.is_free || mat.price_paise <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Material is not available for purchase.' },
        { status: 400 },
      );
    }
    amountPaise = mat.price_paise;
    title = mat.title;
  } else if (parsed.data.package_id) {
    const pkg = await db
      .prepare('SELECT id, title, price_paise, is_published FROM material_packages WHERE id = ?')
      .bind(parsed.data.package_id)
      .first<{ id: string; title: string; price_paise: number; is_published: number }>();
    if (!pkg || !pkg.is_published || pkg.price_paise <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Package is not available for purchase.' },
        { status: 400 },
      );
    }
    amountPaise = pkg.price_paise;
    title = pkg.title;
  }

  const localOrderId = newId();
  await db
    .prepare(
      `INSERT INTO payment_orders (id, profile_id, material_id, package_id, amount_paise, currency, status)
       VALUES (?, ?, ?, ?, ?, 'INR', 'CREATED')`,
    )
    .bind(
      localOrderId,
      guard.session.userId,
      parsed.data.material_id ?? null,
      parsed.data.package_id ?? null,
      amountPaise,
    )
    .run();

  const rzpResult = await createRazorpayOrder({
    keyId: rzp.keyId,
    keySecret: rzp.keySecret,
    amountPaise,
    receipt: `swa_${localOrderId.replaceAll('-', '')}`,
    notes: {
      local_order_id: localOrderId,
      profile_id: guard.session.userId,
      title,
    },
  });

  if (!rzpResult.ok) {
    await db
      .prepare('UPDATE payment_orders SET status = ?, updated_at = ? WHERE id = ?')
      .bind('FAILED', nowIso(), localOrderId)
      .run();
    return NextResponse.json({ ok: false, error: rzpResult.error }, { status: 502 });
  }

  await db
    .prepare('UPDATE payment_orders SET razorpay_order_id = ?, updated_at = ? WHERE id = ?')
    .bind(rzpResult.order.id, nowIso(), localOrderId)
    .run();

  return NextResponse.json({
    ok: true,
    keyId: rzp.keyId,
    orderId: localOrderId,
    razorpayOrderId: rzpResult.order.id,
    amountPaise,
    currency: 'INR',
    title,
  });
}
