import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { StaffVerifyPanel } from '@/components/staff-verify-panel';
import { requireRole } from '@/lib/auth/session';

export default async function StaffVerifyPage() {
  const { profile } = await requireRole(['STAFF', 'ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Verify School Exam Marks"
      subtitle="Review student-submitted school examination marks before they enter analytics."
      navItems={STAFF_NAV}
    >
      <StaffVerifyPanel />
    </PortalShell>
  );
}
