import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const refundSchema = z.object({
  order_id: z.string(),
  amount_paise: z.coerce.number().int().positive(),
  gateway_refund_id: z.string().trim().max(80).optional(),
  reason: z.string().trim().min(5).max(300),
});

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

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const order = await db
    .prepare('SELECT id, amount_paise, status FROM payment_orders WHERE id = ?')
    .bind(parsed.data.order_id)
    .first<{ id: string; amount_paise: number; status: string }>();

  if (!order) {
    return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
  }
  if (order.status === 'REFUNDED') {
    return NextResponse.json(
      { ok: false, error: 'This order has already been refunded.' },
      { status: 409 },
    );
  }
  if (order.status !== 'PAID') {
    return NextResponse.json(
      { ok: false, error: 'Only PAID orders can be refunded.' },
      { status: 400 },
    );
  }
  if (parsed.data.amount_paise > order.amount_paise) {
    return NextResponse.json(
      { ok: false, error: 'Refund amount cannot exceed order amount.' },
      { status: 400 },
    );
  }

  const refundId = newId();
  const now = nowIso();
  await db.batch([
    db
      .prepare(
        `INSERT INTO refunds (id, order_id, amount_paise, gateway_refund_id, reason, processed_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        refundId,
        order.id,
        parsed.data.amount_paise,
        parsed.data.gateway_refund_id ?? null,
        parsed.data.reason,
        guard.session.userId,
      ),
    db
      .prepare('UPDATE payment_orders SET status = ?, updated_at = ? WHERE id = ?')
      .bind('REFUNDED', now, order.id),
    db
      .prepare(
        `UPDATE material_entitlements
         SET status = 'REVOKED', revoked_at = ?, revoke_reason = ?
         WHERE order_id = ?`,
      )
      .bind(now, parsed.data.reason, order.id),
  ]);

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

  return NextResponse.json({ ok: true, refundId });
}
