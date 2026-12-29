import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StudentAttendancePage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Attendance History"
      subtitle="Read-only record of your classroom attendance marked by faculty."
      navItems={STUDENT_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
        Your attendance records will appear here after your teachers save batch rosters.
      </div>
    </PortalShell>
  );
}
