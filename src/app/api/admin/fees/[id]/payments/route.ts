import { NextResponse } from 'next/server';
import { getIndianFinancialYearLabel } from '@/lib/attendance/late';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId, nextReceiptNumber, nowIso } from '@/lib/db/d1';
import { z } from 'zod';

const recordPaymentSchema = z.object({
  amount: z.coerce.number().positive(),
  method: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE']),
  reference_no: z.string().trim().max(80).optional(),
  paid_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(300).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const { id: feeId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = recordPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid payment.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const fee = await db
    .prepare(
      `SELECT f.*, s.admission_no, p.full_name AS student_name
       FROM fee_records f
       JOIN students s ON s.profile_id = f.student_id
       JOIN profiles p ON p.id = f.student_id
       WHERE f.id = ?`,
    )
    .bind(feeId)
    .first<{
      id: string;
      student_id: string;
      label: string;
      base_amount: number;
      discount_amount: number;
      status: string;
      admission_no: string;
      student_name: string;
    }>();

  if (!fee) {
    return NextResponse.json({ ok: false, error: 'Fee record not found.' }, { status: 404 });
  }
  if (fee.status === 'WAIVED') {
    return NextResponse.json(
      { ok: false, error: 'Cannot record payment on a waived fee record.' },
      { status: 400 },
    );
  }

  const preTotalRow = await db
    .prepare(
      'SELECT COALESCE(SUM(amount), 0) AS total_paid FROM fee_payments WHERE fee_record_id = ?',
    )
    .bind(fee.id)
    .first<{ total_paid: number }>();

  const alreadyPaid = Number(preTotalRow?.total_paid ?? 0);
  const netDueCheck = Number(fee.base_amount) - Number(fee.discount_amount);
  const remaining = Math.max(0, netDueCheck - alreadyPaid);
  if (remaining <= 0) {
    return NextResponse.json(
      { ok: false, error: 'This fee record is already fully paid.' },
      { status: 400 },
    );
  }
  if (parsed.data.amount > remaining + 0.01) {
    return NextResponse.json(
      {
        ok: false,
        error: `Payment amount (₹${parsed.data.amount}) exceeds remaining balance (₹${remaining}).`,
      },
      { status: 400 },
    );
  }

  const settings = await db
    .prepare('SELECT * FROM academy_settings WHERE id = 1')
    .first<Record<string, string>>();

  const paymentId = newId();
  await db
    .prepare(
      `INSERT INTO fee_payments (id, fee_record_id, student_id, amount, method, reference_no, paid_on, recorded_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      paymentId,
      fee.id,
      fee.student_id,
      parsed.data.amount,
      parsed.data.method,
      parsed.data.reference_no ?? null,
      parsed.data.paid_on,
      guard.session.userId,
      parsed.data.notes ?? null,
    )
    .run();

  const totalRow = await db
    .prepare(
      'SELECT COALESCE(SUM(amount), 0) AS total_paid FROM fee_payments WHERE fee_record_id = ?',
    )
    .bind(fee.id)
    .first<{ total_paid: number }>();

  const totalPaid = Number(totalRow?.total_paid ?? 0);
  const netDue = Number(fee.base_amount) - Number(fee.discount_amount);
  const nextStatus = totalPaid >= netDue ? 'PAID' : 'PARTIAL';

  await db
    .prepare('UPDATE fee_records SET status = ?, updated_at = ? WHERE id = ?')
    .bind(nextStatus, nowIso(), fee.id)
    .run();

  const fyLabel = getIndianFinancialYearLabel(new Date(`${parsed.data.paid_on}T06:00:00Z`));
  const receiptNumber = await nextReceiptNumber(db, fyLabel);

  const snapshot = {
    academy_name: settings?.academy_name ?? 'Skill Wings Academy',
    founder_signatory: settings?.founder_signatory ?? 'Abinaya',
    address_line1: settings?.address_line1 ?? '',
    address_line2: settings?.address_line2 ?? '',
    phone: settings?.phone ?? '',
    footer_note: settings?.receipt_footer_note ?? 'Non-GST Tuition Receipt',
    receipt_number: receiptNumber,
    student_name: fee.student_name,
    admission_no: fee.admission_no,
    purpose: fee.label,
    paid_on: parsed.data.paid_on,
    amount: parsed.data.amount,
    method: parsed.data.method,
    balance_remaining: Math.max(0, netDue - totalPaid),
  };

  const receiptId = newId();
  await db
    .prepare(
      `INSERT INTO receipts (id, fee_payment_id, student_id, receipt_number, fy_label, snapshot_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(receiptId, paymentId, fee.student_id, receiptNumber, fyLabel, JSON.stringify(snapshot))
    .run();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'RECORD_FEE_PAYMENT',
    entityType: 'fee_payments',
    entityId: paymentId,
    newValues: { amount: parsed.data.amount, method: parsed.data.method, receiptNumber },
  });

  return NextResponse.json(
    {
      ok: true,
      receipt: { id: receiptId, receipt_number: receiptNumber, snapshot_json: snapshot },
      status: nextStatus,
    },
    { status: 201 },
  );
}
