import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminStaffPanel } from '@/components/admin-staff-panel';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminStaffPage() {
  const { profile } = await requireRole(['ADMIN']);
  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Staff & Batch Assignments"
      subtitle="Create faculty accounts with custom usernames and temporary passwords, and assign batches."
      navItems={ADMIN_NAV}
    >
      <AdminStaffPanel />
    </PortalShell>
  );
}
