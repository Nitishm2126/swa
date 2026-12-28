import Link from 'next/link';
import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StaffDashboardPage() {
  const { profile } = await requireRole(['STAFF', 'ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Staff Workspace"
      subtitle="Check in via Admin QR once daily, then immediately mark student attendance for your assigned batches."
      navItems={STAFF_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/staff/check-in"
          className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 transition-colors hover:border-[var(--brand-blue)]"
        >
          <p className="font-mono-num text-xs font-semibold uppercase tracking-[0.08em] text-[var(--brand-gold)]">
            Step 1
          </p>
          <h2 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
            Scan Desk QR Check-In
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Records your daily check-in (flags late arrivals automatically) and opens your roster.
          </p>
        </Link>

        <Link
          href="/staff/attendance"
          className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 transition-colors hover:border-[var(--brand-blue)]"
        >
          <p className="font-mono-num text-xs font-semibold uppercase tracking-[0.08em] text-[var(--brand-gold)]">
            Step 2
          </p>
          <h2 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
            Mark Student Attendance
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            One-tap Present / Absent / Late / Excused marking for assigned batches — fully audited.
          </p>
        </Link>
      </div>
    </PortalShell>
  );
}
