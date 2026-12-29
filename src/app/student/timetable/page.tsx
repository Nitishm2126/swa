import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StudentTimetablePage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Timetable"
      subtitle="Upcoming, rescheduled, and cancelled classes for your enrolled batch (IST)."
      navItems={STUDENT_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
        Batch schedule entries will appear here once sessions are published by administration.
      </div>
    </PortalShell>
  );
}
