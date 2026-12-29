import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminFeesPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Fees & Non-GST FY Receipts"
      subtitle="Mixed fee plans (monthly, term, course, custom), partial payments, and immutable sequential receipts."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
        <p>
          Live APIs wired: <code className="font-mono-num">GET/POST /api/admin/fees</code>,{' '}
          <code className="font-mono-num">POST /api/admin/fees/[id]/payments</code>, and{' '}
          <code className="font-mono-num">POST /api/admin/receipts/[id]/void</code>.
        </p>
        <p>
          Receipt numbers are atomically generated per Indian financial year (
          <code className="font-mono-num">SWA/2026-27/0001</code>) with immutable JSON snapshots
          carrying your configurable founder signatory and Ambattur address.
        </p>
      </div>
    </PortalShell>
  );
}
