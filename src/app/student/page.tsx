import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StudentDashboardPage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title={`Welcome, ${profile.full_name}`}
      subtitle="Personal academic dashboard — attendance, timetable, results, protected quizzes, study materials, and fee receipts."
      navItems={STUDENT_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Single-device session active
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Signing in on another device automatically signs out this session to protect your account
          and assigned study materials. Use the sidebar to check attendance, marks, quizzes, and
          receipts.
        </p>
      </div>
    </PortalShell>
  );
}
