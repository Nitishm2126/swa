import { PortalShell } from '@/components/portal-shell';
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
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
        Live APIs wired: <code className="font-mono-num">GET/POST /api/staff/exams</code> and{' '}
        <code className="font-mono-num">GET/POST /api/staff/exams/[id]/marks</code>.
      </div>
    </PortalShell>
  );
}
