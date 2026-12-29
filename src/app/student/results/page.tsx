import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StudentResultsPage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Tuition Results & Analytics"
      subtitle="Your subject-wise scores and anonymized batch averages (never peers' names or individual scores)."
      navItems={STUDENT_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
        Published tuition test results and anonymized batch comparisons will appear here.
      </div>
    </PortalShell>
  );
}
