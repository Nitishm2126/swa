import { AdminBatchesPanel } from '@/components/admin-batches-panel';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminBatchesPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Batches & Timings"
      subtitle="All class standards, boards, and daily timings (defaults to 6:00 PM – 8:00 PM) can be created and updated here."
      navItems={ADMIN_NAV}
    >
      <AdminBatchesPanel />
    </PortalShell>
  );
}
