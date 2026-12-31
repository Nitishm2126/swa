import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Layers,
  QrCode,
  Users,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { STAFF_NAV } from '@/components/staff-nav';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function StaffDashboardPage() {
  const { userId, profile } = await requireRole(['STAFF', 'ADMIN']);
  const db = getDb();
  const todayIst = getIstDateAndTime(new Date()).dateStr;
  const todayStartUtc = new Date(`${todayIst}T00:00:00+05:30`).toISOString();
  const todayEndUtc = new Date(`${todayIst}T23:59:59+05:30`).toISOString();

  let checkedInLabel = 'Pending Scan';
  let checkedInNote = 'Scan desk QR to log today';
  let checkedInTone: 'green' | 'gold' | 'crimson' = 'gold';
  let isCheckedIn = false;
  let assignedBatchCount = 0;
  let pendingVerifications = 0;
  let todaySessions: Array<{
    id: string;
    starts_at: string;
    ends_at: string;
    room: string | null;
    batch_name: string;
    subject_name: string;
  }> = [];

  if (db) {
    const [todayRec, assignRow, verRow, sessRes] = await Promise.all([
      db
        .prepare(
          'SELECT checked_in_at, is_late, minutes_late FROM staff_attendance_records WHERE staff_id = ? AND check_date = ?',
        )
        .bind(userId, todayIst)
        .first<{ checked_in_at: string; is_late: number; minutes_late: number }>(),
      db
        .prepare(
          'SELECT COUNT(DISTINCT batch_id) AS cnt FROM staff_assignments WHERE staff_id = ? AND assigned_until IS NULL',
        )
        .bind(userId)
        .first<{ cnt: number }>(),
      profile.role === 'ADMIN'
        ? db
            .prepare(
              "SELECT COUNT(*) AS cnt FROM student_marks WHERE origin = 'SCHOOL' AND verification_status = 'PENDING'",
            )
            .first<{ cnt: number }>()
        : db
            .prepare(
              `SELECT COUNT(DISTINCT m.id) AS cnt
               FROM student_marks m
               JOIN batch_enrollments be ON be.student_id = m.student_id AND be.left_at IS NULL
               JOIN staff_assignments sa ON sa.batch_id = be.batch_id AND sa.assigned_until IS NULL
               WHERE m.origin = 'SCHOOL' AND m.verification_status = 'PENDING' AND sa.staff_id = ?`,
            )
            .bind(userId)
            .first<{ cnt: number }>(),
      db
        .prepare(
          `SELECT s.id, s.starts_at, s.ends_at, s.room, b.name AS batch_name, sub.name AS subject_name
           FROM sessions s
           JOIN batches b ON b.id = s.batch_id
           JOIN subjects sub ON sub.id = s.subject_id
           WHERE s.staff_id = ? AND s.starts_at >= ? AND s.starts_at <= ? AND s.status != 'CANCELLED'
           ORDER BY s.starts_at ASC`,
        )
        .bind(userId, todayStartUtc, todayEndUtc)
        .all<{
          id: string;
          starts_at: string;
          ends_at: string;
          room: string | null;
          batch_name: string;
          subject_name: string;
        }>(),
    ]);

    if (todayRec) {
      isCheckedIn = true;
      const timeStr = new Date(todayRec.checked_in_at).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
      });
      if (todayRec.is_late) {
        checkedInLabel = `Late (+${todayRec.minutes_late}m)`;
        checkedInNote = `Checked in at ${timeStr} IST`;
        checkedInTone = 'crimson';
      } else {
        checkedInLabel = 'On Time';
        checkedInNote = `Checked in at ${timeStr} IST`;
        checkedInTone = 'green';
      }
    }
    assignedBatchCount = assignRow?.cnt ?? 0;
    pendingVerifications = verRow?.cnt ?? 0;
    todaySessions = sessRes.results ?? [];
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Staff Workspace"
      subtitle="Check in via Admin QR once daily, manage assigned batch rosters, marks, progress logs, and quizzes."
      navItems={STAFF_NAV}
    >
      {!isCheckedIn && (
        <div className="surface-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-l-4 border-l-[var(--brand-gold)] p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]">
              <QrCode className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-extrabold text-[var(--text-primary)]">
                Daily QR Check-In Pending ({todayIst})
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Scan the Admin desk QR once when you arrive to log attendance before opening batch
                rosters.
              </p>
            </div>
          </div>
          <Link
            href="/staff/check-in"
            className="btn-press inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--brand-blue)] px-4 text-xs font-bold text-white hover:bg-[var(--brand-blue-hover)]"
          >
            Scan Desk QR
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Today's Check-In"
          value={checkedInLabel}
          note={checkedInNote}
          icon={QrCode}
          tone={checkedInTone}
          href="/staff/check-in"
        />
        <StatCard
          label="Assigned Batches"
          value={String(assignedBatchCount)}
          note="Active teaching cohorts"
          icon={Layers}
          tone="blue"
          href="/staff/students"
        />
        <StatCard
          label="Today's Classes"
          value={String(todaySessions.length)}
          note="Scheduled in IST"
          icon={CalendarClock}
          tone="blue"
          href="/staff/attendance"
        />
        <StatCard
          label="Pending School Marks"
          value={String(pendingVerifications)}
          note="Awaiting verification"
          icon={ClipboardCheck}
          tone={pendingVerifications > 0 ? 'gold' : 'green'}
          href="/staff/verify"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="surface-card rounded-2xl p-6">
          <div className="border-b border-[var(--border-rule)] pb-3.5">
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              Daily Classroom Flow
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Recommended daily sequence for assigned cohorts
            </p>
          </div>
          <div className="mt-4 space-y-3">
            <Link
              href="/staff/check-in"
              className="group flex items-start justify-between gap-4 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 p-4 transition-colors hover:border-[var(--brand-blue)] hover:bg-[var(--bg-subtle)]"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-blue-soft)] text-[var(--brand-blue)] dark:text-[#93c5fd]">
                  <QrCode className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <Badge tone="gold" mono>
                    Step 1
                  </Badge>
                  <h3 className="mt-1.5 font-display text-base font-bold text-[var(--text-primary)]">
                    Scan Desk QR Check-In
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Records your daily check-in and opens your student batch attendance roster.
                  </p>
                </div>
              </div>
              <ArrowRight
                className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            <Link
              href="/staff/attendance"
              className="group flex items-start justify-between gap-4 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 p-4 transition-colors hover:border-[var(--brand-blue)] hover:bg-[var(--bg-subtle)]"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-ok-soft)] text-[var(--status-ok)]">
                  <CheckSquare className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <Badge tone="blue" mono>
                    Step 2
                  </Badge>
                  <h3 className="mt-1.5 font-display text-base font-bold text-[var(--text-primary)]">
                    Mark Student Attendance
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    One-tap Present / Absent / Late / Excused marking — audited in real time.
                  </p>
                </div>
              </div>
              <ArrowRight
                className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            <Link
              href="/staff/students"
              className="group flex items-start justify-between gap-4 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 p-4 transition-colors hover:border-[var(--brand-blue)] hover:bg-[var(--bg-subtle)]"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    Assigned Student Directory
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    View student &amp; parent contact numbers for your assigned batches only.
                  </p>
                </div>
              </div>
              <ArrowRight
                className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </section>

        <section className="surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-rule)] pb-3.5">
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              Today&apos;s Scheduled Sessions
            </h2>
            <Badge tone="neutral" mono>
              {todayIst}
            </Badge>
          </div>

          {todaySessions.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={CalendarClock}
                title="No classes scheduled today"
                description="Your upcoming teaching sessions appear here automatically once scheduled by administration."
                action={
                  <Link
                    href="/staff/attendance"
                    className="btn-press inline-flex h-9 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Open Attendance Module
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--border-rule)]">
              {todaySessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {s.batch_name} &middot; {s.subject_name}
                    </p>
                    <p className="font-mono-num text-xs text-[var(--text-muted)]">
                      {new Date(s.starts_at).toLocaleTimeString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      –{' '}
                      {new Date(s.ends_at).toLocaleTimeString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {s.room ? ` · ${s.room}` : ''}
                    </p>
                  </div>
                  <Link
                    href="/staff/attendance"
                    className="btn-press rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-bold text-[var(--brand-blue)] hover:bg-[var(--bg-subtle)] dark:text-[#93c5fd]"
                  >
                    Open Roster
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PortalShell>
  );
}
