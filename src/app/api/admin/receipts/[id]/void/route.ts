import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const voidSchema = z.object({
  reason: z.string().trim().min(3).max(300),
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
      { ok: false, error: parsed.error.issues[0]?.message || 'Void reason required.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('receipts')
    .update({
      voided_at: new Date().toISOString(),
      void_reason: parsed.data.reason,
      voided_by: guard.session.userId,
    })
    .eq('id', receiptId)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'VOID_RECEIPT',
    entityType: 'receipts',
    entityId: receiptId,
    newValues: { reason: parsed.data.reason },
  });

  return NextResponse.json({ ok: true, receipt: data });
}
