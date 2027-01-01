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
import { Card, CardHeader } from '@/components/ui/card';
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
      title="Overview"
      subtitle="Check in via Admin QR once daily, manage assigned batch rosters, marks, progress logs, and quizzes."
      navItems={STAFF_NAV}
    >
      <div className="grid grid-cols-12 gap-3 sm:gap-4">
        {!isCheckedIn && (
          <div className="col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--status-warn)]/30 bg-[var(--status-warn-soft)] p-4">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--bg-surface)] text-[var(--status-warn)]">
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                    Daily QR Check-In Pending ({todayIst})
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Scan the Admin desk QR once when you arrive to log attendance before opening
                    batch rosters.
                  </p>
                </div>
              </div>
              <Link
                href="/staff/check-in"
                className="portal-btn h-9 bg-[var(--accent-btn)] px-3.5 text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
              >
                Scan Desk QR
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Today's Check-In"
            value={checkedInLabel}
            note={checkedInNote}
            icon={QrCode}
            tone={checkedInTone}
            href="/staff/check-in"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Assigned Batches"
            value={String(assignedBatchCount)}
            note="Active teaching cohorts"
            icon={Layers}
            tone="info"
            href="/staff/students"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Today's Classes"
            value={String(todaySessions.length)}
            note="Scheduled in IST"
            icon={CalendarClock}
            tone="info"
            href="/staff/attendance"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Pending School Marks"
            value={String(pendingVerifications)}
            note="Awaiting verification"
            icon={ClipboardCheck}
            tone={pendingVerifications > 0 ? 'gold' : 'green'}
            href="/staff/verify"
          />
        </div>

        <div className="col-span-12 xl:col-span-7">
          <Card className="h-full">
            <CardHeader
              title="Today's Scheduled Sessions"
              description={`Your teaching roster for ${todayIst} IST`}
              action={
                <Badge tone="neutral" mono>
                  {todaySessions.length}
                </Badge>
              }
            />
            {todaySessions.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={CalendarClock}
                  title="No classes scheduled today"
                  description="Your upcoming teaching sessions appear here automatically once scheduled by administration."
                  action={
                    <Link
                      href="/staff/attendance"
                      className="portal-btn h-9 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      Open Attendance Module
                    </Link>
                  }
                />
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--border-rule)]">
                {todaySessions.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                        {s.batch_name} &middot; {s.subject_name}
                      </p>
                      <p className="font-mono-num text-[12px] text-[var(--text-tertiary)]">
                        {new Date(s.starts_at).toLocaleTimeString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        &ndash;{' '}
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
                      className="portal-btn h-9 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      Open Roster
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="col-span-12 xl:col-span-5">
          <Card className="h-full">
            <CardHeader
              title="Daily Classroom Flow"
              description="Recommended sequence for assigned cohorts"
            />
            <div className="mt-4 space-y-2.5">
              {[
                {
                  href: '/staff/check-in',
                  icon: QrCode,
                  step: 'Step 1',
                  title: 'Scan Desk QR Check-In',
                  desc: 'Log your daily arrival against the rotating desk QR.',
                  iconTone: 'bg-[var(--accent-soft)] text-[var(--accent)]',
                },
                {
                  href: '/staff/attendance',
                  icon: CheckSquare,
                  step: 'Step 2',
                  title: 'Mark Student Attendance',
                  desc: 'Record Present / Absent / Late / Excused status.',
                  iconTone: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
                },
                {
                  href: '/staff/students',
                  icon: Users,
                  step: 'Directory',
                  title: 'Assigned Student Directory',
                  desc: 'View student and parent contacts for your batches.',
                  iconTone: 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]',
                },
              ].map(({ href, icon: Icon, step, title, desc, iconTone }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-start justify-between gap-3 rounded-[8px] border border-[var(--border-rule)] bg-[var(--bg-canvas)] p-3.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] ${iconTone}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-tertiary)]">
                        {step}
                      </p>
                      <p className="text-[14px] font-medium text-[var(--text-primary)]">{title}</p>
                      <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{desc}</p>
                    </div>
                  </div>
                  <ArrowRight
                    className="mt-1 h-4 w-4 shrink-0 text-[var(--text-tertiary)] transition-colors group-hover:text-[var(--text-primary)]"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </PortalShell>
  );
}
