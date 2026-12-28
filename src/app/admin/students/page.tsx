import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminStudentsPanel } from '@/components/admin-students-panel';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminStudentsPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Students & CSV Import"
      subtitle="Provision individual or bulk student accounts with custom usernames, temporary passwords, and DPDP consent tracking."
      navItems={ADMIN_NAV}
    >
      <AdminStudentsPanel />
    </PortalShell>
  );
}
