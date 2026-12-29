'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Printer } from 'lucide-react';

interface FeeRow {
  id: string;
  plan_type: string;
  label: string;
  base_amount: number;
  discount_amount: number;
  due_date: string;
  status: string;
  students: { admission_no: string; profiles: { full_name: string } | null } | null;
  fee_payments: Array<{ id: string; amount: number }>;
}

interface StudentOption {
  profile_id: string;
  admission_no: string;
  profiles: { full_name: string; username: string } | null;
}

interface ReceiptSnapshot {
  academy_name: string;
  founder_signatory: string;
  address_line1: string;
  address_line2: string;
  phone: string;
  footer_note: string;
  receipt_number: string;
  student_name: string;
  admission_no: string;
  purpose: string;
  paid_on: string;
  amount: number;
  method: string;
  balance_remaining: number;
}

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
  const [receipt, setReceipt] = useState<ReceiptSnapshot | null>(null);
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
      receipt?: { snapshot_json: ReceiptSnapshot };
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

  return (
    <div className="space-y-8">
      {notice && (
        <p className="rounded bg-[var(--status-ok-soft)] px-4 py-2 text-sm text-[var(--status-ok)]">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded bg-[var(--brand-crimson-soft)] px-4 py-2 text-sm text-[var(--brand-crimson)]">
          {error}
        </p>
      )}

      {receipt && (
        <section className="rounded-lg border-2 border-[var(--brand-blue)] bg-white p-6 text-[#141a23]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ded8cb] pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold">{receipt.academy_name}</h2>
              <p className="text-xs text-[#435061]">
                {receipt.address_line1}, {receipt.address_line2} &middot; {receipt.phone}
              </p>
            </div>
            <div className="text-right font-mono-num text-xs">
              <p className="font-semibold">{receipt.receipt_number}</p>
              <p className="text-[#606d7d]">Paid on {receipt.paid_on}</p>
            </div>
          </div>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#606d7d]">Student</dt>
              <dd className="font-medium">
                {receipt.student_name} ({receipt.admission_no})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#606d7d]">Purpose</dt>
              <dd>{receipt.purpose}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#606d7d]">Amount Paid ({receipt.method})</dt>
              <dd className="font-mono-num text-base font-semibold">₹{receipt.amount}</dd>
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
              className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#1b4d8e] px-4 text-xs font-semibold text-white"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="inline-flex h-10 items-center rounded-md border border-[#c8c0af] px-4 text-xs font-medium"
            >
              Close
            </button>
          </div>
        </section>
      )}

      <form
        onSubmit={handleCreateFee}
        className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-lg font-semibold">Create Fee Plan</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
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
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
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
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="number"
            min={0}
            value={baseAmount}
            onChange={(e) => setBaseAmount(Number(e.target.value))}
            placeholder="Amount (₹)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <input
            type="number"
            min={0}
            value={discountAmount}
            onChange={(e) => setDiscountAmount(Number(e.target.value))}
            placeholder="Discount (₹)"
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={!studentId}
          className="inline-flex h-11 items-center rounded-md bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white disabled:opacity-50 dark:text-[#0d131c]"
        >
          Add Fee Record
        </button>
      </form>

      {activeFee && (
        <form
          onSubmit={handleRecordPayment}
          className="space-y-3 rounded-lg border border-[var(--brand-gold)] bg-[var(--brand-gold-soft)] p-5"
        >
          <p className="text-sm font-semibold">
            Record Payment — {activeFee.students?.profiles?.full_name} ({activeFee.label})
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="number"
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-sm"
            />
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
              className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm"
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
              className="h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-md bg-[var(--brand-blue)] px-4 text-xs font-semibold text-white dark:text-[#0d131c]"
            >
              Save Payment &amp; Issue Receipt
            </button>
            <button
              type="button"
              onClick={() => setActiveFee(null)}
              className="inline-flex h-10 items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-rule)] px-6 py-4">
          <h2 className="font-display text-lg font-semibold">Fee Ledger ({fees.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Plan / Label</th>
                <th className="px-5 py-3">Net Due</th>
                <th className="px-5 py-3">Paid</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {fees.map((f) => {
                const net = Number(f.base_amount) - Number(f.discount_amount);
                const paid = (f.fee_payments ?? []).reduce((s, p) => s + Number(p.amount), 0);
                const bal = Math.max(0, net - paid);
                return (
                  <tr key={f.id}>
                    <td className="px-5 py-3">
                      {f.students?.profiles?.full_name}{' '}
                      <span className="font-mono-num text-xs text-[var(--text-muted)]">
                        {f.students?.admission_no}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {f.label}{' '}
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        ({f.plan_type})
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono-num">₹{net}</td>
                    <td className="px-5 py-3 font-mono-num">₹{paid}</td>
                    <td className="px-5 py-3 font-mono-num text-xs">{f.status}</td>
                    <td className="px-5 py-3">
                      {bal > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFee(f);
                            setPayAmount(bal);
                          }}
                          className="rounded border border-[var(--border-strong)] px-3 py-1 text-xs font-medium"
                        >
                          Record Payment
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {fees.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-6 text-center text-sm text-[var(--text-muted)]"
                  >
                    No fee records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
