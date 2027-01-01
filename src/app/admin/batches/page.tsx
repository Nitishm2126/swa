import { AdminBatchesPanel } from '@/components/admin-batches-panel';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { Card, CardHeader } from '@/components/ui/card';
import { MetricBar } from '@/components/ui/data-viz';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function AdminBatchesPage() {
  const { profile } = await requireRole(['ADMIN']);
  const db = getDb();

  let activeBatches = 0;
  let totalCapacity = 0;
  let totalEnrolled = 0;
  let defaultTiming = '6:00 PM – 8:00 PM';

  if (db) {
    const [bRow, eRow, sRow] = await Promise.all([
      db
        .prepare(
          'SELECT COUNT(*) AS cnt, COALESCE(SUM(capacity), 0) AS cap FROM batches WHERE is_archived = 0',
        )
        .first<{ cnt: number; cap: number }>(),
      db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM batch_enrollments be
           JOIN batches b ON b.id = be.batch_id
           WHERE be.left_at IS NULL AND b.is_archived = 0`,
        )
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT default_batch_timing FROM academy_settings WHERE id = 1')
        .first<{ default_batch_timing: string }>(),
    ]);
    activeBatches = Number(bRow?.cnt ?? 0);
    totalCapacity = Number(bRow?.cap ?? 0);
    totalEnrolled = Number(eRow?.cnt ?? 0);
    defaultTiming = sRow?.default_batch_timing || defaultTiming;
  }

  const fillPct = totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Batches & Timings"
      subtitle="All class standards, boards, and daily timings (defaults to 6:00 PM – 8:00 PM) can be created and updated here."
      navItems={ADMIN_NAV}
    >
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-9 min-w-0">
          <AdminBatchesPanel />
        </div>
        <aside className="col-span-12 xl:col-span-3 space-y-4">
          <Card>
            <CardHeader title="Batch Summary" description="Active cohorts snapshot" />
            <dl className="mt-4 space-y-3 text-[13px]">
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-secondary)]">Active batches</dt>
                <dd className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {activeBatches}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-secondary)]">Total capacity</dt>
                <dd className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {totalCapacity}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--text-secondary)]">Enrolled seats</dt>
                <dd className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {totalEnrolled}
                </dd>
              </div>
              <div className="pt-2 border-t border-[var(--border-rule)]">
                <MetricBar
                  label="Seat Utilization"
                  valueLabel={`${fillPct}%`}
                  percentage={fillPct}
                  tone={fillPct >= 90 ? 'gold' : 'blue'}
                />
              </div>
              <div className="pt-2 border-t border-[var(--border-rule)]">
                <dt className="text-[12px] text-[var(--text-tertiary)]">Default timing</dt>
                <dd className="mt-0.5 font-mono-num text-[13px] font-medium text-[var(--text-primary)]">
                  {defaultTiming}
                </dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>
    </PortalShell>
  );
}
