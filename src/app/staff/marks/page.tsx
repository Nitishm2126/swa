import { PortalShell } from '@/components/portal-shell';
import { StaffMarksPanel } from '@/components/staff-marks-panel';
import { STAFF_NAV } from '@/components/staff-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StaffMarksPage() {
  const { profile } = await requireRole(['STAFF', 'ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Tuition Test Marks"
      subtitle="Create tests and edit student marks freely for assigned batches (ABSENT kept distinct from 0, fully audited)."
      navItems={STAFF_NAV}
    >
      <StaffMarksPanel />
    </PortalShell>
  );
}
