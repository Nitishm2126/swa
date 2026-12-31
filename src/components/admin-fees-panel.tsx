'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Ban, IndianRupee, Plus, Printer } from 'lucide-react';
import {
  type PrintableReceiptSnapshot,
  ReceiptPrintButton,
} from '@/components/receipt-print-button';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';

interface FeePaymentRow {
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
}

interface FeeRow {
  id: string;
  plan_type: string;
  label: string;
  base_amount: number;
  discount_amount: number;
  due_date: string;
  status: string;
  students: { admission_no: string; profiles: { full_name: string } | null } | null;
  fee_payments: FeePaymentRow[];
}

interface StudentOption {
  profile_id: string;
  admission_no: string;
  profiles: { full_name: string; username: string } | null;
}

const FEE_STATUS_TONE: Record<string, 'green' | 'gold' | 'crimson' | 'blue' | 'neutral'> = {
  PAID: 'green',
  PARTIAL: 'blue',
  DUE: 'gold',
  OVERDUE: 'crimson',
  WAIVED: 'neutral',
};

export function AdminFeesPanel() {
  const [fees, setFees] = useState<FeeRow[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [studentId, setStudentId] = useState('');
  const [planType, setPlanType] = useState<'MONTHLY' | 'TERM' | 'COURSE' | 'CUSTOM'>('MONTHLY');
  const [label, setLabel] = useState('Monthly Tuition Fee');
  const [baseAmount, setBaseAmount] = useState(2000);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [dueDate, setDueDate] = useState('2027-01-05');

  const [activeFee, setActiveFee] = useState<FeeRow | null>(null);
  const [payAmount, setPayAmount] = useState(2000);
  const [payMethod, setPayMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE'>('UPI');
  const [payRef, setPayRef] = useState('');
  const [receipt, setReceipt] = useState<PrintableReceiptSnapshot | null>(null);

  // Void receipt modal
  const [voidTarget, setVoidTarget] = useState<{
    receiptId: string;
    receiptNumber: string;
  } | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidBusy, setVoidBusy] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [fRes, oRes] = await Promise.all([
      fetch('/api/admin/fees'),
      fetch('/api/catalog/options'),
    ]);
    const fJson = (await fRes.json()) as { ok?: boolean; fees?: FeeRow[] };
    const oJson = (await oRes.json()) as { ok?: boolean; students?: StudentOption[] };
    if (fJson.ok && fJson.fees) setFees(fJson.fees);
    if (oJson.ok && oJson.students) {
      setStudents(oJson.students);
      if (!studentId && oJson.students[0]) setStudentId(oJson.students[0].profile_id);
    }
  }, [studentId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCreateFee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const res = await fetch('/api/admin/fees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        student_id: studentId,
        plan_type: planType,
        label,
        base_amount: baseAmount,
        discount_amount: discountAmount,
        due_date: dueDate,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setError(data.error || 'Could not create fee record.');
      return;
    }
    setNotice(`Created fee plan "${label}".`);
    await loadAll();
  }

  async function handleRecordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeFee) return;
    setNotice(null);
    setError(null);
    const res = await fetch(`/api/admin/fees/${activeFee.id}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: payAmount,
        method: payMethod,
        reference_no: payRef || undefined,
        paid_on: new Date().toISOString().slice(0, 10),
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      receipt?: { snapshot_json: PrintableReceiptSnapshot };
    };
    if (!res.ok) {
      setError(data.error || 'Could not record payment.');
      return;
    }
    if (data.receipt?.snapshot_json) {
      setReceipt(data.receipt.snapshot_json);
    }
    setNotice('Payment recorded and immutable non-GST receipt issued.');
    setActiveFee(null);
    setPayRef('');
    await loadAll();
  }

  async function handleVoidReceipt(event: FormEvent) {
    event.preventDefault();
    if (!voidTarget) return;
    setVoidBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/receipts/${voidTarget.receiptId}/void`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: voidReason }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not void receipt.');
        return;
      }
      setNotice(`Receipt ${voidTarget.receiptNumber} marked as VOIDED (audit logged).`);
      setVoidTarget(null);
      setVoidReason('');
      await loadAll();
    } finally {
      setVoidBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {notice && <AlertBanner tone="success">{notice}</AlertBanner>}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {receipt && (
        <section className="rounded-2xl border-2 border-[var(--brand-blue)] bg-white p-6 text-[#141a23] shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ded8cb] pb-4">
            <div>
              <h2 className="font-display text-xl font-bold">{receipt.academy_name}</h2>
              <p className="text-xs text-[#435061]">
                {receipt.address_line1}, {receipt.address_line2} &middot; {receipt.phone}
              </p>
            </div>
            <div className="text-right font-mono-num text-xs">
              <p className="font-bold">{receipt.receipt_number}</p>
              <p className="text-[#606d7d]">Paid on {receipt.paid_on}</p>
            </div>
          </div>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#606d7d]">Student</dt>
              <dd className="font-semibold">
                {receipt.student_name} ({receipt.admission_no})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#606d7d]">Purpose</dt>
              <dd>{receipt.purpose}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#606d7d]">Amount Paid ({receipt.method})</dt>
              <dd className="font-mono-num text-base font-bold">₹{receipt.amount}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#606d7d]">Remaining Balance</dt>
              <dd className="font-mono-num">₹{receipt.balance_remaining}</dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#ded8cb] pt-4 text-xs">
            <span className="text-[#606d7d]">{receipt.footer_note}</span>
            <span className="font-semibold">Authorized Signatory: {receipt.founder_signatory}</span>
          </div>
          <div className="mt-4 flex gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#133b70] px-4 text-xs font-bold text-white"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="inline-flex h-10 items-center rounded-lg border border-[#c8c0af] px-4 text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </section>
      )}

      <form onSubmit={handleCreateFee} className="surface-card space-y-4 rounded-2xl p-6">
        <div className="flex items-center gap-2 border-b border-[var(--border-rule)] pb-3">
          <Plus className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold">Create Fee Plan</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="input-field"
          >
            {students.length === 0 && <option value="">Add students first</option>}
            {students.map((s) => (
              <option key={s.profile_id} value={s.profile_id}>
                {s.admission_no} — {s.profiles?.full_name}
              </option>
            ))}
          </select>
          <select
            value={planType}
            onChange={(e) => setPlanType(e.target.value as typeof planType)}
            className="input-field"
          >
            <option value="MONTHLY">Monthly</option>
            <option value="TERM">Term-Wise</option>
            <option value="COURSE">One-Time Course</option>
            <option value="CUSTOM">Custom</option>
          </select>
          <input
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Fee label"
            className="input-field"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="number"
            min={0}
            value={baseAmount}
            onChange={(e) => setBaseAmount(Number(e.target.value))}
            placeholder="Amount (₹)"
            className="input-field font-mono-num"
          />
          <input
            type="number"
            min={0}
            value={discountAmount}
            onChange={(e) => setDiscountAmount(Number(e.target.value))}
            placeholder="Discount (₹)"
            className="input-field font-mono-num"
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="input-field font-mono-num"
          />
        </div>
        <button
          type="submit"
          disabled={!studentId}
          className="btn-press inline-flex h-11 items-center rounded-lg bg-[var(--brand-blue)] px-5 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-50 dark:text-[#080e18]"
        >
          Add Fee Record
        </button>
      </form>

      {activeFee && (
        <form
          onSubmit={handleRecordPayment}
          className="space-y-3 rounded-2xl border border-[var(--brand-gold)]/50 bg-[var(--brand-gold-soft)] p-5"
        >
          <p className="text-sm font-bold text-[var(--text-primary)]">
            Record Payment — {activeFee.students?.profiles?.full_name} ({activeFee.label})
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="number"
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              className="input-field font-mono-num"
            />
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
              className="input-field"
            >
              <option value="UPI">UPI</option>
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
            </select>
            <input
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="Reference / UTR (optional)"
              className="input-field font-mono-num text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="btn-press inline-flex h-10 items-center rounded-lg bg-[var(--brand-blue)] px-4 text-xs font-bold text-white dark:text-[#080e18]"
            >
              Save Payment &amp; Issue Receipt
            </button>
            <button
              type="button"
              onClick={() => setActiveFee(null)}
              className="inline-flex h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-extrabold">
            Fee Ledger &amp; Issued Receipts ({fees.length})
          </h2>
        </div>
        {fees.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={IndianRupee}
              title="No fee records yet"
              description="Create a monthly, term-wise, or course fee plan above to start recording payments and issuing sequential non-GST receipts."
            />
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-rule)]">
            {fees.map((f) => {
              const net = Number(f.base_amount) - Number(f.discount_amount);
              const paid = (f.fee_payments ?? []).reduce((s, p) => s + Number(p.amount), 0);
              const bal = Math.max(0, net - paid);
              return (
                <div key={f.id} className="p-5 hover:bg-[var(--bg-subtle)]/25">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[var(--text-primary)]">
                          {f.students?.profiles?.full_name}
                        </p>
                        <Badge tone="neutral" mono>
                          {f.students?.admission_no}
                        </Badge>
                        <Badge tone={FEE_STATUS_TONE[f.status] ?? 'neutral'} mono>
                          {f.status}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {f.label} &middot; <span className="font-mono-num">{f.plan_type}</span>{' '}
                        &middot; Due <span className="font-mono-num">{f.due_date}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="text-right font-mono-num text-xs">
                        <p className="font-bold text-[var(--text-primary)]">
                          Net ₹{net} &middot; Paid ₹{paid}
                        </p>
                        <p className="text-[var(--text-muted)]">Balance ₹{bal}</p>
                      </div>
                      {bal > 0 && f.status !== 'WAIVED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFee(f);
                            setPayAmount(bal);
                          }}
                          className="btn-press rounded-lg bg-[var(--brand-blue)] px-3 py-1.5 text-xs font-bold text-white dark:text-[#080e18]"
                        >
                          Record Payment
                        </button>
                      )}
                    </div>
                  </div>

                  {f.fee_payments && f.fee_payments.length > 0 && (
                    <ul className="mt-3 space-y-1.5 border-t border-[var(--border-rule)] pt-3 text-xs">
                      {f.fee_payments.map((p) => {
                        const snapshot = p.snapshot_json
                          ? (JSON.parse(p.snapshot_json) as PrintableReceiptSnapshot)
                          : null;
                        return (
                          <li
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-3 py-2"
                          >
                            <span className="font-mono-num text-[var(--text-secondary)]">
                              {p.paid_on} &middot; {p.method} &middot;{' '}
                              <strong className="text-[var(--text-primary)]">₹{p.amount}</strong>
                              {p.reference_no ? ` (${p.reference_no})` : ''}
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              {p.voided_at ? (
                                <Badge tone="crimson" mono>
                                  VOIDED ({p.receipt_number})
                                </Badge>
                              ) : (
                                <>
                                  {snapshot && <ReceiptPrintButton snapshot={snapshot} />}
                                  {p.receipt_id && p.receipt_number && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setVoidTarget({
                                          receiptId: p.receipt_id!,
                                          receiptNumber: p.receipt_number!,
                                        });
                                        setVoidReason('');
                                      }}
                                      className="inline-flex items-center gap-1 rounded-md border border-[var(--brand-crimson)]/40 px-2 py-1 text-[11px] font-semibold text-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-soft)]"
                                    >
                                      <Ban className="h-3 w-3" aria-hidden="true" />
                                      Void
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        title={`Void Receipt ${voidTarget?.receiptNumber ?? ''}`}
        subtitle="Issued receipts are never deleted; voiding records an immutable reversal reason in the audit log."
        maxWidth="sm"
      >
        <form onSubmit={handleVoidReceipt} className="space-y-4">
          <div>
            <label htmlFor="void-reason" className="mb-1.5 block text-xs font-bold uppercase">
              Void / Reversal Reason (min 5 chars)
            </label>
            <input
              id="void-reason"
              required
              minLength={5}
              maxLength={300}
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="e.g., Duplicate payment entry / cheque bounced"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setVoidTarget(null)}
              className="h-10 rounded-lg border border-[var(--border-strong)] px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={voidBusy}
              className="btn-press h-10 rounded-lg bg-[var(--brand-crimson)] px-4 text-xs font-bold text-white"
            >
              {voidBusy ? 'Voiding…' : 'Confirm Void'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
