import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminEnquiriesPanel } from '@/components/admin-enquiries-panel';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminEnquiriesPage() {
  const { profile } = await requireRole(['ADMIN']);
  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Admissions Enquiries"
      subtitle="Track public enquiries across NEW → CONTACTED → ENROLLED → CLOSED."
      navItems={ADMIN_NAV}
    >
      <AdminEnquiriesPanel />
    </PortalShell>
  );
}
