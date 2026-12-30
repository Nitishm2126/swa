import { AnnouncementsPanel } from '@/components/announcements-panel';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StudentAnnouncementsPage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Announcements"
      subtitle="Important updates and schedules shared by Skill Wings Academy."
      navItems={STUDENT_NAV}
    >
      <AnnouncementsPanel canPublish={false} />
    </PortalShell>
  );
}
