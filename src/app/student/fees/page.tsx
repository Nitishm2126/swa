import { IndianRupee } from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import {
  type PrintableReceiptSnapshot,
  ReceiptPrintButton,
} from '@/components/receipt-print-button';
import { STUDENT_NAV } from '@/components/student-nav';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

interface FeeRow {
  id: string;
  plan_type: string;
  label: string;
  base_amount: number;
  discount_amount: number;
  due_date: string;
  status: string;
}

interface PaymentRow {
  id: string;
  fee_record_id: string;
  amount: number;
  method: string;
  reference_no: string | null;
  paid_on: string;
  receipt_number: string | null;
  voided_at: string | null;
  snapshot_json: string | null;
}

const FEE_TONE: Record<string, 'green' | 'blue' | 'gold' | 'crimson' | 'neutral'> = {
  PAID: 'green',
  PARTIAL: 'blue',
  DUE: 'gold',
  OVERDUE: 'crimson',
  WAIVED: 'neutral',
};

export default async function StudentFeesPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const db = getDb();

  let fees: FeeRow[] = [];
  const paymentsByFee = new Map<string, PaymentRow[]>();

  if (db) {
    const [feeRes, payRes] = await Promise.all([
      db
        .prepare(
          `SELECT id, plan_type, label, base_amount, discount_amount, due_date, status
           FROM fee_records WHERE student_id = ? ORDER BY due_date DESC`,
        )
        .bind(userId)
        .all<FeeRow>(),
      db
        .prepare(
          `SELECT fp.id, fp.fee_record_id, fp.amount, fp.method, fp.reference_no, fp.paid_on,
                  r.receipt_number, r.voided_at, r.snapshot_json
           FROM fee_payments fp
           LEFT JOIN receipts r ON r.fee_payment_id = fp.id
           WHERE fp.student_id = ?
           ORDER BY fp.paid_on DESC`,
        )
        .bind(userId)
        .all<PaymentRow>(),
    ]);
    fees = feeRes.results ?? [];
    for (const p of payRes.results ?? []) {
      const list = paymentsByFee.get(p.fee_record_id) ?? [];
      list.push(p);
      paymentsByFee.set(p.fee_record_id, list);
    }
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Fees & Non-GST Receipts"
      subtitle="View your tuition fee ledger, balance, and print immutable issued receipts."
      navItems={STUDENT_NAV}
    >
      <section className="space-y-4">
        {fees.length === 0 ? (
          <EmptyState
            icon={IndianRupee}
            title="No fee plans recorded yet"
            description="Your assigned tuition fee plans, partial payments, and non-GST printable receipts will appear here."
          />
        ) : (
          fees.map((f) => {
            const payments = paymentsByFee.get(f.id) ?? [];
            const net = Number(f.base_amount) - Number(f.discount_amount);
            const paid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
            const balance = Math.max(0, net - paid);
            const pct = net > 0 ? Math.min(100, Math.round((paid / net) * 100)) : 100;
            return (
              <article key={f.id} className="surface-card rounded-[12px] p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-rule)] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-extrabold">{f.label}</h2>
                      <Badge tone={FEE_TONE[f.status] ?? 'neutral'} dot mono>
                        {f.status}
                      </Badge>
                    </div>
                    <p className="mt-1 font-mono-num text-xs text-[var(--text-muted)]">
                      {f.plan_type} &middot; Due {f.due_date}
                    </p>
                  </div>
                  <div className="text-right font-mono-num text-sm">
                    <p className="font-bold">
                      Net ₹{net} &middot; Paid ₹{paid}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">Balance ₹{balance}</p>
                  </div>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--status-ok)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {payments.length > 0 && (
                  <ul className="mt-4 divide-y divide-[var(--border-rule)] text-xs">
                    {payments.map((p) => {
                      const snapshot = p.snapshot_json
                        ? (JSON.parse(p.snapshot_json) as PrintableReceiptSnapshot)
                        : null;
                      return (
                        <li
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <span className="font-mono-num text-[var(--text-secondary)]">
                            {p.paid_on} &middot; {p.method} &middot;{' '}
                            <strong className="text-[var(--text-primary)]">₹{p.amount}</strong>
                            {p.reference_no ? ` (${p.reference_no})` : ''}
                          </span>
                          {snapshot && !p.voided_at && <ReceiptPrintButton snapshot={snapshot} />}
                          {p.voided_at && (
                            <Badge tone="crimson" mono>
                              VOIDED ({p.receipt_number})
                            </Badge>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </article>
            );
          })
        )}
      </section>
    </PortalShell>
  );
}
