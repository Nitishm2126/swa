import Link from 'next/link';
import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function StaffDashboardPage() {
  const { userId, profile } = await requireRole(['STAFF', 'ADMIN']);
  const db = getDb();
  const todayIst = getIstDateAndTime(new Date()).dateStr;

  let checkedInLabel = 'Not checked in yet';
  let assignedBatchCount = 0;
  let pendingVerifications = 0;

  if (db) {
    const [todayRec, assignRow, verRow] = await Promise.all([
      db
        .prepare(
          'SELECT checked_in_at, is_late, minutes_late FROM staff_attendance_records WHERE staff_id = ? AND check_date = ?',
        )
        .bind(userId, todayIst)
        .first<{ checked_in_at: string; is_late: number; minutes_late: number }>(),
      db
        .prepare(
          'SELECT COUNT(*) AS cnt FROM staff_assignments WHERE staff_id = ? AND assigned_until IS NULL',
        )
        .bind(userId)
        .first<{ cnt: number }>(),
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM student_marks WHERE origin = 'SCHOOL' AND verification_status = 'PENDING'",
        )
        .first<{ cnt: number }>(),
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
    assignedBatchCount = assignRow?.cnt ?? 0;
    pendingVerifications = verRow?.cnt ?? 0;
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
