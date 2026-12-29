import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminFeesPanel } from '@/components/admin-fees-panel';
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
      subtitle="Mixed fee plans, partial payments, and immutable sequential receipts with print-to-PDF support."
      navItems={ADMIN_NAV}
    >
      <AdminFeesPanel />
    </PortalShell>
  );
}
