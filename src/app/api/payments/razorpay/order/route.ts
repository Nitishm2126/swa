import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createRazorpayOrder, getRazorpayConfig } from '@/lib/security/razorpay';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { z } from 'zod';

const createOrderSchema = z
  .object({
    material_id: z.string().uuid().optional(),
    package_id: z.string().uuid().optional(),
  })
  .refine((d) => (d.material_id ? 1 : 0) + (d.package_id ? 1 : 0) === 1, {
    message: 'Specify exactly one of material_id or package_id.',
  });

/**
 * Phase 5b: Creates a Razorpay order strictly from the database price (paise).
 * Never trusts a client-supplied amount.
 */
export async function POST(request: Request) {
  const guard = await requireApiRole(['BUYER', 'STUDENT']);
  if (!guard.ok) return guard.response;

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

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  let amountPaise = 0;
  let title = '';
  if (parsed.data.material_id) {
    const { data: mat } = await admin
      .from('materials')
      .select('id, title, price_paise, is_free, is_published, is_archived')
      .eq('id', parsed.data.material_id)
      .single();
    if (!mat || !mat.is_published || mat.is_archived || mat.is_free || mat.price_paise <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Material is not available for purchase.' },
        { status: 400 },
      );
    }
    amountPaise = mat.price_paise;
    title = mat.title;
  } else if (parsed.data.package_id) {
    const { data: pkg } = await admin
      .from('material_packages')
      .select('id, title, price_paise, is_published')
      .eq('id', parsed.data.package_id)
      .single();
    if (!pkg || !pkg.is_published || pkg.price_paise <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Package is not available for purchase.' },
        { status: 400 },
      );
    }
    amountPaise = pkg.price_paise;
    title = pkg.title;
  }

  const { data: localOrder, error: insertErr } = await admin
    .from('payment_orders')
    .insert({
      profile_id: guard.session.userId,
      material_id: parsed.data.material_id ?? null,
      package_id: parsed.data.package_id ?? null,
      amount_paise: amountPaise,
      currency: 'INR',
      status: 'CREATED',
    })
    .select('id')
    .single();

  if (insertErr || !localOrder) {
    return NextResponse.json(
      { ok: false, error: insertErr?.message || 'Could not create order.' },
      { status: 500 },
    );
  }

  const rzpResult = await createRazorpayOrder({
    keyId: rzp.keyId,
    keySecret: rzp.keySecret,
    amountPaise,
    receipt: `swa_${localOrder.id.replaceAll('-', '')}`,
    notes: {
      local_order_id: localOrder.id,
      profile_id: guard.session.userId,
      title,
    },
  });

  if (!rzpResult.ok) {
    await admin.from('payment_orders').update({ status: 'FAILED' }).eq('id', localOrder.id);
    return NextResponse.json({ ok: false, error: rzpResult.error }, { status: 502 });
  }

  await admin
    .from('payment_orders')
    .update({ razorpay_order_id: rzpResult.order.id })
    .eq('id', localOrder.id);

  return NextResponse.json({
    ok: true,
    keyId: rzp.keyId,
    orderId: localOrder.id,
    razorpayOrderId: rzpResult.order.id,
    amountPaise,
    currency: 'INR',
    title,
  });
}
