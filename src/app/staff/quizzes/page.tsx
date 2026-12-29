import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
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
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
        Live API wired: <code className="font-mono-num">GET/POST /api/staff/quizzes</code>. Correct
        answers are stripped from student reads by RLS and the safe{' '}
        <code className="font-mono-num">quiz_options_student</code> view.
      </div>
    </PortalShell>
  );
}
