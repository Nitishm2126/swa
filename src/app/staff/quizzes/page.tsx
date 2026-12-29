import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { StaffQuizzesPanel } from '@/components/staff-quizzes-panel';
import { requireRole } from '@/lib/auth/session';

export default async function StaffQuizzesPage() {
  const { profile } = await requireRole(['STAFF', 'ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Online Quizzes"
      subtitle="Create objective MCQ quizzes with server-enforced timers and default AFTER_DEADLINE answer reveal."
      navItems={STAFF_NAV}
    >
      <StaffQuizzesPanel />
    </PortalShell>
  );
}
