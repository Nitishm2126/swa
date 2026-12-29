import { PortalShell } from '@/components/portal-shell';
import {
  type PrintableReceiptSnapshot,
  ReceiptPrintButton,
} from '@/components/receipt-print-button';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface StudentFeeRow {
  id: string;
  plan_type: string;
  label: string;
  base_amount: number;
  discount_amount: number;
  due_date: string;
  status: string;
  fee_payments: Array<{
    id: string;
    amount: number;
    method: string;
    reference_no: string | null;
    paid_on: string;
    receipts: {
      id: string;
      receipt_number: string;
      voided_at: string | null;
      snapshot_json: PrintableReceiptSnapshot;
    } | null;
  }>;
}

export default async function StudentFeesPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const supabase = await createSupabaseServerClient();

  let fees: StudentFeeRow[] = [];
  if (supabase) {
    const { data } = await supabase
      .from('fee_records')
      .select(
        'id, plan_type, label, base_amount, discount_amount, due_date, status, fee_payments(id, amount, method, reference_no, paid_on, receipts(id, receipt_number, voided_at, snapshot_json))',
      )
      .eq('student_id', userId)
      .order('due_date', { ascending: false });
    fees = (data as unknown as StudentFeeRow[] | null) ?? [];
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
          <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
            Recorded fee plans, partial payments, and non-GST receipts will appear here.
          </div>
        ) : (
          fees.map((f) => {
            const net = Number(f.base_amount) - Number(f.discount_amount);
            const paid = (f.fee_payments ?? []).reduce((sum, p) => sum + Number(p.amount), 0);
            const balance = Math.max(0, net - paid);
            return (
              <article
                key={f.id}
                className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-rule)] pb-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold">{f.label}</h2>
                    <p className="font-mono-num text-xs text-[var(--text-muted)]">
                      {f.plan_type} &middot; Due {f.due_date}
                    </p>
                  </div>
                  <div className="text-right font-mono-num text-sm">
                    <p className="font-semibold">
                      Net ₹{net} &middot; Paid ₹{paid}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Balance ₹{balance} ({f.status})
                    </p>
                  </div>
                </div>

                {(f.fee_payments ?? []).length > 0 && (
                  <ul className="mt-3 divide-y divide-[var(--border-rule)] text-xs">
                    {f.fee_payments.map((p) => (
                      <li
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2"
                      >
                        <span className="font-mono-num text-[var(--text-secondary)]">
                          {p.paid_on} &middot; {p.method} &middot; ₹{p.amount}
                          {p.reference_no ? ` (${p.reference_no})` : ''}
                        </span>
                        {p.receipts && !p.receipts.voided_at && p.receipts.snapshot_json && (
                          <ReceiptPrintButton snapshot={p.receipts.snapshot_json} />
                        )}
                        {p.receipts?.voided_at && (
                          <span className="font-mono-num text-[var(--brand-crimson)]">
                            VOIDED ({p.receipts.receipt_number})
                          </span>
                        )}
                      </li>
                    ))}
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
