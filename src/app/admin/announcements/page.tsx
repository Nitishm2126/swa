import { ADMIN_NAV } from '@/components/admin-nav';
import { AnnouncementsPanel } from '@/components/announcements-panel';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminAnnouncementsPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Announcements"
      subtitle="Publish academy-wide, role-targeted, or batch-specific notices with read tracking."
      navItems={ADMIN_NAV}
    >
      <AnnouncementsPanel canPublish />
    </PortalShell>
  );
}
