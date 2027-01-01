import { AlertCircle, CheckCircle2, IndianRupee } from 'lucide-react';
import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminFeesPanel } from '@/components/admin-fees-panel';
import { PortalShell } from '@/components/portal-shell';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function AdminFeesPage() {
  const { profile } = await requireRole(['ADMIN']);
  const db = getDb();

  let collectedTotal = 0;
  let outstandingTotal = 0;
  let overdueTotal = 0;
  let monthlySeries: Array<{ month: string; total: number }> = [];

  if (db) {
    const [paidRow, feeRow, monthRes] = await Promise.all([
      db
        .prepare('SELECT COALESCE(SUM(amount), 0) AS total FROM fee_payments')
        .first<{ total: number }>(),
      db
        .prepare(
          `SELECT
             COALESCE(SUM(MAX(0, (f.base_amount - f.discount_amount) - COALESCE(p.paid, 0))), 0) AS outstanding,
             COALESCE(SUM(CASE WHEN f.status = 'OVERDUE'
               THEN MAX(0, (f.base_amount - f.discount_amount) - COALESCE(p.paid, 0))
               ELSE 0 END), 0) AS overdue
           FROM fee_records f
           LEFT JOIN (
             SELECT fee_record_id, SUM(amount) AS paid FROM fee_payments GROUP BY fee_record_id
           ) p ON p.fee_record_id = f.id
           WHERE f.status IN ('DUE', 'PARTIAL', 'OVERDUE')`,
        )
        .first<{ outstanding: number; overdue: number }>(),
      db
        .prepare(
          `SELECT substr(paid_on, 1, 7) AS month, SUM(amount) AS total
           FROM fee_payments
           GROUP BY substr(paid_on, 1, 7)
           ORDER BY month DESC
           LIMIT 6`,
        )
        .all<{ month: string; total: number }>(),
    ]);

    collectedTotal = Number(paidRow?.total ?? 0);
    outstandingTotal = Number(feeRow?.outstanding ?? 0);
    overdueTotal = Number(feeRow?.overdue ?? 0);
    monthlySeries = (monthRes.results ?? []).reverse();
  }

  const maxMonthly = Math.max(1, ...monthlySeries.map((m) => Number(m.total)));

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Fees & Non-GST FY Receipts"
      subtitle="Mixed fee plans, partial payments, and immutable sequential receipts with print-to-PDF support."
      navItems={ADMIN_NAV}
    >
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Collected"
          value={`₹${collectedTotal.toLocaleString('en-IN')}`}
          note="All recorded fee payments"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Outstanding"
          value={`₹${outstandingTotal.toLocaleString('en-IN')}`}
          note="Due, partial, and overdue balance"
          icon={IndianRupee}
          tone="gold"
        />
        <StatCard
          label="Overdue"
          value={`₹${overdueTotal.toLocaleString('en-IN')}`}
          note="Past configured due date"
          icon={AlertCircle}
          tone={overdueTotal > 0 ? 'crimson' : 'default'}
        />
      </div>

      <Card className="mb-4">
        <CardHeader
          title="Monthly Collection"
          description="Derived directly from recorded fee payments (latest 6 months)"
        />
        {monthlySeries.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={IndianRupee}
              title="No fee payments recorded yet"
              description="Once fee payments are logged below, monthly collection bars appear here automatically."
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {monthlySeries.map((m) => {
              const heightPct = Math.max(8, Math.round((Number(m.total) / maxMonthly) * 100));
              return (
                <div key={m.month} className="flex flex-col items-center gap-1.5">
                  <span className="font-mono-num text-[11px] font-medium text-[var(--text-primary)]">
                    ₹{Number(m.total).toLocaleString('en-IN')}
                  </span>
                  <div className="flex h-24 w-full items-end rounded-[8px] bg-[var(--bg-canvas)] p-1.5">
                    <div
                      className="w-full rounded-[4px] bg-[var(--accent)]"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-[var(--text-tertiary)]">
                    {m.month}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <AdminFeesPanel />
    </PortalShell>
  );
}
