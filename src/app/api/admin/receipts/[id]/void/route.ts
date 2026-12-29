import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const voidSchema = z.object({
  reason: z.string().trim().min(5).max(300),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: receiptId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = voidSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Provide a void reason.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  await db
    .prepare('UPDATE receipts SET voided_at = ?, void_reason = ?, voided_by = ? WHERE id = ?')
    .bind(nowIso(), parsed.data.reason, guard.session.userId, receiptId)
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'VOID_RECEIPT',
    entityType: 'receipts',
    entityId: receiptId,
    newValues: { reason: parsed.data.reason },
  });

  return NextResponse.json({ ok: true });
}
