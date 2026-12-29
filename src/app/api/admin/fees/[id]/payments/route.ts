import { NextResponse } from 'next/server';
import { getIndianFinancialYearLabel } from '@/lib/attendance/late';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';

const paymentSchema = z.object({
  amount: z.coerce.number().positive().max(500000),
  method: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE']),
  reference_no: z.string().trim().max(80).optional(),
  paid_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(300).optional(),
});

/**
 * Records a full or partial manual tuition payment and atomically issues an
 * immutable non-GST sequential FY receipt (e.g., SWA/2026-27/0001).
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: feeRecordId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = paymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid payment.' },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Supabase not configured.' }, { status: 503 });
  }

  const { data: fee } = await supabase
    .from('fee_records')
    .select('*, students(admission_no, profiles(full_name, username)), fee_payments(amount)')
    .eq('id', feeRecordId)
    .single();
  if (!fee) {
    return NextResponse.json({ ok: false, error: 'Fee record not found.' }, { status: 404 });
  }

  const { data: payment, error: payErr } = await supabase
    .from('fee_payments')
    .insert({
      fee_record_id: fee.id,
      student_id: fee.student_id,
      amount: parsed.data.amount,
      method: parsed.data.method,
      reference_no: parsed.data.reference_no ?? null,
      paid_on: parsed.data.paid_on,
      recorded_by: guard.session.userId,
      notes: parsed.data.notes ?? null,
    })
    .select('*')
    .single();
  if (payErr || !payment) {
    return NextResponse.json(
      { ok: false, error: payErr?.message || 'Payment insert failed.' },
      { status: 400 },
    );
  }

  const prevPaid = ((fee.fee_payments as Array<{ amount: number }>) ?? []).reduce(
    (sum, p) => sum + Number(p.amount),
    0,
  );
  const netDue = Number(fee.base_amount) - Number(fee.discount_amount);
  const totalPaid = prevPaid + Number(parsed.data.amount);
  const balanceAfter = Math.max(0, netDue - totalPaid);
  const nextStatus = balanceAfter <= 0 ? 'PAID' : 'PARTIAL';

  await supabase.from('fee_records').update({ status: nextStatus }).eq('id', fee.id);

  const fyLabel = getIndianFinancialYearLabel(new Date(`${parsed.data.paid_on}T06:00:00Z`));
  const { data: receiptNumber, error: seqErr } = await supabase.rpc('next_receipt_number', {
    target_fy_label: fyLabel,
  });

  if (seqErr || !receiptNumber) {
    return NextResponse.json(
      { ok: false, error: seqErr?.message || 'Could not generate receipt number.' },
      { status: 500 },
    );
  }

  const { data: settings } = await supabase
    .from('academy_settings')
    .select('*')
    .eq('id', 1)
    .single();
  const snapshot = {
    academy_name: settings?.academy_name ?? 'Skill Wings Academy',
    founder_signatory: settings?.founder_signatory ?? 'Abinaya',
    address_line1: settings?.address_line1 ?? '',
    address_line2: settings?.address_line2 ?? '',
    phone: settings?.phone ?? '',
    footer_note: settings?.receipt_footer_note ?? 'Non-GST tuition fee receipt.',
    receipt_number: receiptNumber,
    student_name:
      (fee.students as { profiles?: { full_name?: string } } | null)?.profiles?.full_name ?? '',
    admission_no: (fee.students as { admission_no?: string } | null)?.admission_no ?? '',
    purpose: fee.label,
    paid_on: parsed.data.paid_on,
    amount: parsed.data.amount,
    method: parsed.data.method,
    reference_no: parsed.data.reference_no ?? null,
    balance_remaining: balanceAfter,
    gst_applicable: false,
  };

  const { data: receipt, error: rcptErr } = await supabase
    .from('receipts')
    .insert({
      fee_payment_id: payment.id,
      student_id: fee.student_id,
      receipt_number: String(receiptNumber),
      fy_label: fyLabel,
      snapshot_json: snapshot,
    })
    .select('*')
    .single();
  if (rcptErr) {
    return NextResponse.json({ ok: false, error: rcptErr.message }, { status: 500 });
  }

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'RECORD_FEE_PAYMENT_AND_RECEIPT',
    entityType: 'receipts',
    entityId: receipt.id,
    newValues: { receipt_number: receiptNumber, amount: parsed.data.amount, status: nextStatus },
  });

  return NextResponse.json({ ok: true, payment, receipt }, { status: 201 });
}
