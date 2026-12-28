import { PortalShell } from '@/components/portal-shell';
import { StaffAttendanceRoster } from '@/components/staff-attendance-roster';
import { STAFF_NAV } from '@/components/staff-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StaffAttendancePage() {
  const { profile } = await requireRole(['STAFF', 'ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Student Batch Attendance"
      subtitle="Mark and edit attendance for your assigned batches. Every save is recorded in the audit log."
      navItems={STAFF_NAV}
    >
      <StaffAttendanceRoster />
    </PortalShell>
  );
}
