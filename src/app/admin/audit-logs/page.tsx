import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminAuditLogsPanel } from '@/components/admin-audit-logs-panel';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminAuditLogsPage() {
  const { profile } = await requireRole(['ADMIN']);
  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Append-Only Audit Logs"
      subtitle="Immutable trail of every attendance edit, mark change, receipt action, and settings update."
      navItems={ADMIN_NAV}
    >
      <AdminAuditLogsPanel />
    </PortalShell>
  );
}
