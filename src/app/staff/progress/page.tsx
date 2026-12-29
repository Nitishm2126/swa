import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StaffProgressPage() {
  const { profile } = await requireRole(['STAFF', 'ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Daily Teaching Progress"
      subtitle="Log topics covered, syllabus completion percentage, homework, and lesson remarks."
      navItems={STAFF_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
        Live API wired: <code className="font-mono-num">GET/POST /api/staff/progress</code>.
      </div>
    </PortalShell>
  );
}
