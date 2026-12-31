import { NextResponse } from 'next/server';
import { recordAuditLog } from '@/lib/audit';
import { requireApiRole } from '@/lib/auth/api-guard';
import { getDb, newId } from '@/lib/db/d1';
import { z } from 'zod';

const createFeeSchema = z.object({
  student_id: z.string(),
  plan_type: z.enum(['MONTHLY', 'TERM', 'COURSE', 'CUSTOM']),
  label: z.string().trim().min(2).max(120),
  base_amount: z.coerce.number().min(0),
  discount_amount: z.coerce.number().min(0).default(0),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(400).optional(),
});

export async function GET() {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const [feesRes, paymentsRes] = await Promise.all([
    db
      .prepare(
        `SELECT f.*, s.admission_no, p.full_name AS student_name
         FROM fee_records f
         JOIN students s ON s.profile_id = f.student_id
         JOIN profiles p ON p.id = f.student_id
         ORDER BY f.due_date DESC
         LIMIT 200`,
      )
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT fp.id, fp.fee_record_id, fp.amount, fp.method, fp.reference_no, fp.paid_on,
                r.id AS receipt_id, r.receipt_number, r.voided_at, r.void_reason, r.snapshot_json
         FROM fee_payments fp
         LEFT JOIN receipts r ON r.fee_payment_id = fp.id
         ORDER BY fp.paid_on DESC`,
      )
      .all<{
        id: string;
        fee_record_id: string;
        amount: number;
        method: string;
        reference_no: string | null;
        paid_on: string;
        receipt_id: string | null;
        receipt_number: string | null;
        voided_at: string | null;
        void_reason: string | null;
        snapshot_json: string | null;
      }>(),
  ]);

  const payMap = new Map<
    string,
    Array<{
      id: string;
      amount: number;
      method: string;
      reference_no: string | null;
      paid_on: string;
      receipt_id: string | null;
      receipt_number: string | null;
      voided_at: string | null;
      void_reason: string | null;
      snapshot_json: string | null;
    }>
  >();
  for (const pay of paymentsRes.results ?? []) {
    const arr = payMap.get(pay.fee_record_id) ?? [];
    arr.push({
      id: pay.id,
      amount: pay.amount,
      method: pay.method,
      reference_no: pay.reference_no,
      paid_on: pay.paid_on,
      receipt_id: pay.receipt_id,
      receipt_number: pay.receipt_number,
      voided_at: pay.voided_at,
      void_reason: pay.void_reason,
      snapshot_json: pay.snapshot_json,
    });
    payMap.set(pay.fee_record_id, arr);
  }

  const fees = (feesRes.results ?? []).map((f) => ({
    ...f,
    students: {
      admission_no: f.admission_no,
      profiles: { full_name: f.student_name },
    },
    fee_payments: payMap.get(String(f.id)) ?? [],
  }));

  return NextResponse.json({ ok: true, fees });
}

export async function POST(request: Request) {
  const guard = await requireApiRole(['ADMIN']);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = createFeeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid fee record.' },
      { status: 400 },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: false, error: 'Database not configured.' }, { status: 503 });
  }

  const year = await db
    .prepare('SELECT id FROM academic_years WHERE is_current = 1 LIMIT 1')
    .first<{ id: string }>();
  if (!year) {
    return NextResponse.json(
      { ok: false, error: 'No current academic year found.' },
      { status: 400 },
    );
  }

  const id = newId();
  try {
    await db
      .prepare(
        `INSERT INTO fee_records
          (id, student_id, academic_year_id, plan_type, label, base_amount, discount_amount, due_date, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        parsed.data.student_id,
        year.id,
        parsed.data.plan_type,
        parsed.data.label,
        parsed.data.base_amount,
        parsed.data.discount_amount,
        parsed.data.due_date,
        parsed.data.notes ?? null,
        guard.session.userId,
      )
      .run();
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }

  const created = await db.prepare('SELECT * FROM fee_records WHERE id = ?').bind(id).first();

  await recordAuditLog({
    actorId: guard.session.userId,
    action: 'CREATE_FEE_RECORD',
    entityType: 'fee_records',
    entityId: id,
    newValues: parsed.data as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true, fee: created }, { status: 201 });
}
