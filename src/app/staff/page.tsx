import Link from 'next/link';
import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default async function StaffDashboardPage() {
  const { userId, profile } = await requireRole(['STAFF', 'ADMIN']);
  const supabase = await createSupabaseServerClient();
  const todayIst = getIstDateAndTime(new Date()).dateStr;

  let checkedInLabel = 'Not checked in yet';
  let assignedBatchCount = 0;
  let pendingVerifications = 0;

  if (supabase) {
    const [{ data: todayRec }, { count: assignCount }, { count: verCount }] = await Promise.all([
      supabase
        .from('staff_attendance_records')
        .select('checked_in_at, is_late, minutes_late')
        .eq('staff_id', userId)
        .eq('check_date', todayIst)
        .maybeSingle(),
      supabase
        .from('staff_assignments')
        .select('*', { count: 'exact', head: true })
        .eq('staff_id', userId)
        .is('assigned_until', null),
      supabase
        .from('student_marks')
        .select('*', { count: 'exact', head: true })
        .eq('origin', 'SCHOOL')
        .eq('verification_status', 'PENDING'),
    ]);

    if (todayRec) {
      const timeStr = new Date(todayRec.checked_in_at).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
      });
      checkedInLabel = todayRec.is_late
        ? `Late (${todayRec.minutes_late} min) at ${timeStr}`
        : `On time at ${timeStr}`;
    }
    assignedBatchCount = assignCount ?? 0;
    pendingVerifications = verCount ?? 0;
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Staff Workspace"
      subtitle="Check in via Admin QR once daily, then immediately mark student attendance for your assigned batches."
      navItems={STAFF_NAV}
    >
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs uppercase text-[var(--text-muted)]">Today&apos;s Check-In</p>
          <p className="mt-1 font-mono-num text-sm font-semibold text-[var(--text-primary)]">
            {checkedInLabel}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs uppercase text-[var(--text-muted)]">Assigned Batches</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold">{assignedBatchCount}</p>
        </div>
        <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs uppercase text-[var(--text-muted)]">Pending School Marks</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--brand-gold)]">
            {pendingVerifications}
          </p>
        </div>
      </div>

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
