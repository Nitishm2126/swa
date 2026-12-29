import { ADMIN_NAV } from '@/components/admin-nav';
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
      subtitle="Read-only trail of every attendance edit, mark change, receipt action, and settings update."
      navItems={ADMIN_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
        Live API wired: <code className="font-mono-num">GET /api/admin/audit-logs</code>. Database
        triggers enforce strict immutability — rows cannot be updated or deleted.
      </div>
    </PortalShell>
  );
}
