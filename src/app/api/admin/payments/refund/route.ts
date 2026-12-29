import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { z } from 'zod';

const refundSchema = z.object({
  order_id: z.string().uuid(),
  amount_paise: z.coerce.number().int().positive(),
  gateway_refund_id: z.string().trim().max(80).optional(),
  reason: z.string().trim().min(5).max(300),
});

/**
 * Records a refund (duplicate payment / technical error exceptions per Refund Policy),
 * marks the order REFUNDED, and revokes linked material entitlements.
 */
export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid refund payload.' },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: order } = await admin
    .from('payment_orders')
    .select('id, amount_paise, status')
    .eq('id', parsed.data.order_id)
    .single();
  if (!order) {
    return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
  }
  if (parsed.data.amount_paise > order.amount_paise) {
    return NextResponse.json(
      { ok: false, error: 'Refund amount cannot exceed order amount.' },
      { status: 400 },
    );
  }

  const { data: refund, error: refErr } = await admin
    .from('refunds')
    .insert({
      order_id: order.id,
      amount_paise: parsed.data.amount_paise,
      gateway_refund_id: parsed.data.gateway_refund_id ?? null,
      reason: parsed.data.reason,
      processed_by: guard.session.userId,
    })
    .select('*')
    .single();

  if (refErr) {
    return NextResponse.json({ ok: false, error: refErr.message }, { status: 400 });
  }

  await admin.from('payment_orders').update({ status: 'REFUNDED' }).eq('id', order.id);
  await admin
    .from('material_entitlements')
    .update({
      status: 'REVOKED',
      revoked_at: new Date().toISOString(),
      revoke_reason: parsed.data.reason,
    })
    .eq('order_id', order.id);

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'REFUND_ORDER',
    entityType: 'payment_orders',
    entityId: order.id,
    oldValues: { status: order.status },
    newValues: {
      status: 'REFUNDED',
      amount_paise: parsed.data.amount_paise,
      reason: parsed.data.reason,
    },
  });

  return NextResponse.json({ ok: true, refund });
}
