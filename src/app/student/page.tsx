import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  FolderLock,
  HelpCircle,
  IndianRupee,
  Megaphone,
  ShieldCheck,
} from 'lucide-react';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { Badge } from '@/components/ui/badge';
import { AttendanceRing } from '@/components/ui/data-viz';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function StudentDashboardPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const db = getDb();
  const nowIso = new Date().toISOString();

  let attendancePct: number | null = null;
  let activeMaterials = 0;
  let pendingSchoolMarks = 0;
  let feeDueTotal = 0;
  let enrollmentLabel: string | null = null;
  let upcomingClasses: Array<{
    id: string;
    starts_at: string;
    ends_at: string;
    room: string | null;
    status: string;
    subject_name: string;
  }> = [];
  let activeQuizzes: Array<{
    id: string;
    title: string;
    closes_at: string;
    duration_minutes: number;
    subject_name: string;
  }> = [];
  let unreadAnnouncements = 0;

  if (db) {
    const [attRes, matRow, schRow, feeRow, enrollRow, classRes, quizRes, annRow] =
      await Promise.all([
        db
          .prepare('SELECT status FROM attendance_records WHERE student_id = ? LIMIT 200')
          .bind(userId)
          .all<{ status: string }>(),
        db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM material_entitlements
             WHERE profile_id = ? AND status = 'ACTIVE' AND expires_at > ?`,
          )
          .bind(userId, nowIso)
          .first<{ cnt: number }>(),
        db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM student_marks
             WHERE student_id = ? AND origin = 'SCHOOL' AND verification_status = 'PENDING'`,
          )
          .bind(userId)
          .first<{ cnt: number }>(),
        db
          .prepare(
            `SELECT COALESCE(SUM(MAX(0, (f.base_amount - f.discount_amount) - COALESCE(p.paid, 0))), 0) AS pending
             FROM fee_records f
             LEFT JOIN (
               SELECT fee_record_id, SUM(amount) AS paid FROM fee_payments GROUP BY fee_record_id
             ) p ON p.fee_record_id = f.id
             WHERE f.student_id = ? AND f.status IN ('DUE', 'PARTIAL', 'OVERDUE')`,
          )
          .bind(userId)
          .first<{ pending: number }>(),
        db
          .prepare(
            `SELECT s.admission_no, s.grade, b.code AS board_code, bt.name AS batch_name
             FROM students s
             JOIN boards b ON b.id = s.board_id
             LEFT JOIN batch_enrollments be ON be.student_id = s.profile_id AND be.left_at IS NULL
             LEFT JOIN batches bt ON bt.id = be.batch_id
             WHERE s.profile_id = ?
             LIMIT 1`,
          )
          .bind(userId)
          .first<{
            admission_no: string;
            grade: number;
            board_code: string;
            batch_name: string | null;
          }>(),
        db
          .prepare(
            `SELECT s.id, s.starts_at, s.ends_at, s.room, s.status, sub.name AS subject_name
             FROM sessions s
             JOIN batch_enrollments be ON be.batch_id = s.batch_id AND be.left_at IS NULL
             JOIN subjects sub ON sub.id = s.subject_id
             WHERE be.student_id = ? AND s.ends_at >= ?
             ORDER BY s.starts_at ASC
             LIMIT 4`,
          )
          .bind(userId, nowIso)
          .all<{
            id: string;
            starts_at: string;
            ends_at: string;
            room: string | null;
            status: string;
            subject_name: string;
          }>(),
        db
          .prepare(
            `SELECT DISTINCT q.id, q.title, q.closes_at, q.duration_minutes, sub.name AS subject_name
             FROM quizzes q
             JOIN quiz_assignments qa ON qa.quiz_id = q.id
             JOIN batch_enrollments be ON be.batch_id = qa.batch_id AND be.left_at IS NULL
             JOIN subjects sub ON sub.id = q.subject_id
             WHERE be.student_id = ? AND q.status = 'PUBLISHED' AND q.closes_at >= ?
             ORDER BY q.closes_at ASC
             LIMIT 4`,
          )
          .bind(userId, nowIso)
          .all<{
            id: string;
            title: string;
            closes_at: string;
            duration_minutes: number;
            subject_name: string;
          }>(),
        db
          .prepare(
            `SELECT COUNT(*) AS cnt
             FROM announcements a
             LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND ar.profile_id = ?
             WHERE ar.profile_id IS NULL
               AND (a.audience_role IS NULL OR a.audience_role = 'STUDENT')
               AND (a.batch_id IS NULL OR a.batch_id IN (
                 SELECT batch_id FROM batch_enrollments WHERE student_id = ? AND left_at IS NULL
               ))`,
          )
          .bind(userId, userId)
          .first<{ cnt: number }>(),
      ]);

    const att = attRes.results ?? [];
    if (att.length > 0) {
      const ok = att.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      attendancePct = Math.round((ok / att.length) * 100);
    }
    activeMaterials = matRow?.cnt ?? 0;
    pendingSchoolMarks = schRow?.cnt ?? 0;
    feeDueTotal = Number(feeRow?.pending ?? 0);
    if (enrollRow) {
      enrollmentLabel = `${enrollRow.admission_no} · ${enrollRow.grade}th ${enrollRow.board_code}${enrollRow.batch_name ? ` · ${enrollRow.batch_name}` : ''}`;
    }
    upcomingClasses = classRes.results ?? [];
    activeQuizzes = quizRes.results ?? [];
    unreadAnnouncements = annRow?.cnt ?? 0;
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title={`Welcome, ${profile.full_name}`}
      subtitle={
        enrollmentLabel
          ? `${enrollmentLabel} — attendance, classes, marks, quizzes, and protected study materials.`
          : 'Personal academic dashboard — attendance, timetable, results, protected quizzes, study materials, and fee receipts.'
      }
      navItems={STUDENT_NAV}
    >
      {/* Student Cohort Snapshot + Radial Attendance Ring */}
      <section className="surface-card mb-6 flex flex-wrap items-center justify-between gap-6 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <AttendanceRing percentage={attendancePct} label="Overall attendance" size={78} />
          <div>
            <Badge tone="green" dot mono>
              Active Learner
            </Badge>
            <h2 className="mt-1.5 font-display text-lg font-extrabold text-[var(--text-primary)]">
              {enrollmentLabel ?? profile.full_name}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Consistent attendance &amp; weekly assessments keep you exam-ready.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/student/results"
            className="btn-press inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--brand-blue)] px-4 text-xs font-bold text-white hover:bg-[var(--brand-blue-hover)]"
          >
            View Analytics &amp; Rank
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/student/school-marks"
            className="btn-press inline-flex h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Submit School Marks
          </Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Attendance"
          value={attendancePct !== null ? `${attendancePct}%` : '—'}
          note="Read-only classroom log"
          icon={CheckSquare}
          tone="green"
          href="/student/attendance"
          progressPct={attendancePct}
        />
        <StatCard
          label="Active Materials"
          value={String(activeMaterials)}
          note="Protected view-only library"
          icon={FolderLock}
          tone="blue"
          href="/student/materials"
        />
        <StatCard
          label="Pending Marks"
          value={String(pendingSchoolMarks)}
          note="School marks awaiting check"
          icon={ClipboardCheck}
          tone={pendingSchoolMarks > 0 ? 'gold' : 'green'}
          href="/student/school-marks"
        />
        <StatCard
          label="Fee Balance"
          value={`₹${feeDueTotal.toLocaleString('en-IN')}`}
          note="View ledger & non-GST receipts"
          icon={IndianRupee}
          tone={feeDueTotal > 0 ? 'crimson' : 'green'}
          href="/student/fees"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Upcoming Classes */}
        <section className="surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-rule)] pb-3.5">
            <div className="flex items-center gap-2">
              <CalendarClock
                className="h-4 w-4 text-[var(--brand-blue)] dark:text-[#93c5fd]"
                aria-hidden="true"
              />
              <h2 className="font-display text-lg font-extrabold">Upcoming Classes</h2>
            </div>
            <Link
              href="/student/timetable"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-blue)] hover:underline dark:text-[#93c5fd]"
            >
              Full timetable <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          {upcomingClasses.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={CalendarClock}
                title="No upcoming classes yet"
                description="Scheduled classes for your enrolled batch will appear here with IST timings and room details."
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--border-rule)]">
              {upcomingClasses.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">{c.subject_name}</p>
                    <p className="font-mono-num text-xs text-[var(--text-muted)]">
                      {new Date(c.starts_at).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {c.room ? ` · ${c.room}` : ''}
                    </p>
                  </div>
                  <Badge tone={c.status === 'CANCELLED' ? 'crimson' : 'blue'} mono>
                    {c.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Active Quizzes + Quick Links */}
        <section className="surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-rule)] pb-3.5">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[var(--brand-crimson)]" aria-hidden="true" />
              <h2 className="font-display text-lg font-extrabold">Active Quizzes</h2>
            </div>
            <Link
              href="/student/quizzes"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-blue)] hover:underline dark:text-[#93c5fd]"
            >
              Open quizzes <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          {activeQuizzes.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={HelpCircle}
                title="No active quizzes open"
                description="When teachers publish a timed MCQ quiz for your cohort, you can attempt it directly here."
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--border-rule)]">
              {activeQuizzes.map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">{q.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {q.subject_name} &middot;{' '}
                      <span className="font-mono-num">{q.duration_minutes} mins</span>
                    </p>
                  </div>
                  <Link
                    href="/student/quizzes"
                    className="btn-press rounded-lg bg-[var(--brand-blue)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--brand-blue-hover)]"
                  >
                    Attempt
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[var(--border-rule)] pt-4">
            <Link
              href="/student/announcements"
              className="flex items-center justify-between rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5 text-xs font-bold transition-colors hover:border-[var(--border-strong)]"
            >
              <span className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[var(--brand-gold)]" aria-hidden="true" />
                Announcements
              </span>
              {unreadAnnouncements > 0 && (
                <Badge tone="crimson" mono>
                  {unreadAnnouncements}
                </Badge>
              )}
            </Link>
            <Link
              href="/student/results"
              className="flex items-center justify-between rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5 text-xs font-bold transition-colors hover:border-[var(--border-strong)]"
            >
              <span className="flex items-center gap-2">
                <BookOpen
                  className="h-4 w-4 text-[var(--brand-blue)] dark:text-[#93c5fd]"
                  aria-hidden="true"
                />
                Analytics &amp; Rank
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      <div className="surface-card mt-6 flex items-start gap-3 rounded-2xl border-l-4 border-l-[var(--status-ok)] p-5">
        <ShieldCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-ok)]"
          aria-hidden="true"
        />
        <div>
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Single-device session protection active
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Signing in on another device automatically signs out this session to protect your
            account, quiz attempts, and assigned study materials.
          </p>
        </div>
      </div>
    </PortalShell>
  );
}
