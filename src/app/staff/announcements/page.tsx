import { AnnouncementsPanel } from '@/components/announcements-panel';
import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StaffAnnouncementsPage() {
  const { profile } = await requireRole(['STAFF', 'ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Announcements"
      subtitle="Read academy notices and publish updates for your batches."
      navItems={STAFF_NAV}
    >
      <AnnouncementsPanel canPublish />
    </PortalShell>
  );
}
