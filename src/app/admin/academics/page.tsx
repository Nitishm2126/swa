import { AdminAcademicsPanel } from '@/components/admin-academics-panel';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminAcademicsPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Academic Structure"
      subtitle="Manage academic years, boards (Matric, CBSE, and more), and active subjects."
      navItems={ADMIN_NAV}
    >
      <AdminAcademicsPanel />
    </PortalShell>
  );
}
