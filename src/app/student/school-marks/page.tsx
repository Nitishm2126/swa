import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { StudentSchoolMarksPanel } from '@/components/student-school-marks-panel';
import { requireRole } from '@/lib/auth/session';

export default async function StudentSchoolMarksPage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="School Examination Marks"
      subtitle="Submit school exam marks for faculty verification. Verified marks are locked; fixes require a correction request."
      navItems={STUDENT_NAV}
    >
      <StudentSchoolMarksPanel />
    </PortalShell>
  );
}
