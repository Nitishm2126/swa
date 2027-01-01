import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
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
import { Card, CardHeader } from '@/components/ui/card';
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
  let latestResult: {
    exam_title: string;
    obtained_marks: number | null;
    max_marks: number;
    is_absent: number;
    exam_date: string;
  } | null = null;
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
    const [attRes, matRow, schRow, feeRow, enrollRow, classRes, quizRes, annRow, latestMarkRow] =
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
        db
          .prepare(
            `SELECT e.title AS exam_title, m.obtained_marks, m.max_marks, m.is_absent, e.exam_date
             FROM student_marks m
             JOIN examinations e ON e.id = m.examination_id
             WHERE m.student_id = ? AND m.verification_status = 'APPROVED'
             ORDER BY e.exam_date DESC, m.created_at DESC
             LIMIT 1`,
          )
          .bind(userId)
          .first<{
            exam_title: string;
            obtained_marks: number | null;
            max_marks: number;
            is_absent: number;
            exam_date: string;
          }>(),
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
    latestResult = latestMarkRow ?? null;
  }

  const nextClass = upcomingClasses[0] ?? null;

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Overview"
      subtitle={
        enrollmentLabel
          ? `${enrollmentLabel} — attendance, classes, marks, quizzes, and protected study materials.`
          : 'Personal academic dashboard — attendance, timetable, results, protected quizzes, study materials, and fee receipts.'
      }
      navItems={STUDENT_NAV}
    >
      <div className="grid grid-cols-12 gap-3 sm:gap-4">
        {/* Top Row: Attendance Ring + Next Class + Latest Test Result + Fee Balance */}
        <div className="col-span-6 xl:col-span-3">
          <Card className="flex h-full flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-4">
            <AttendanceRing percentage={attendancePct} label="Overall attendance" size={64} />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--text-secondary)] sm:text-[12px]">
                Attendance
              </p>
              <p className="mt-0.5 font-mono-num text-[20px] font-semibold text-[var(--text-primary)] sm:text-[22px]">
                {attendancePct !== null ? `${attendancePct}%` : '—'}
              </p>
              <Link
                href="/student/attendance"
                className="text-[11px] font-medium text-[var(--accent)] hover:underline sm:text-[12px]"
              >
                View history
              </Link>
            </div>
          </Card>
        </div>

        <div className="col-span-6 xl:col-span-3">
          <StatCard
            label="Next Class"
            value={nextClass ? nextClass.subject_name : 'None scheduled'}
            note={
              nextClass
                ? `${new Date(nextClass.starts_at).toLocaleString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    weekday: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}${nextClass.room ? ` · ${nextClass.room}` : ''}`
                : 'Check timetable for updates'
            }
            icon={CalendarClock}
            tone="info"
            href="/student/timetable"
          />
        </div>

        <div className="col-span-6 xl:col-span-3">
          <StatCard
            label="Latest Test Result"
            value={
              latestResult
                ? latestResult.is_absent
                  ? 'Absent'
                  : `${latestResult.obtained_marks ?? 0} / ${latestResult.max_marks}`
                : 'No results yet'
            }
            note={latestResult ? latestResult.exam_title : 'Approved marks appear here'}
            icon={Award}
            tone={latestResult ? 'green' : 'default'}
            href="/student/results"
          />
        </div>

        <div className="col-span-6 xl:col-span-3">
          <StatCard
            label="Fee Balance"
            value={`₹${feeDueTotal.toLocaleString('en-IN')}`}
            note="View ledger & receipts"
            icon={IndianRupee}
            tone={feeDueTotal > 0 ? 'crimson' : 'green'}
            href="/student/fees"
          />
        </div>

        {/* Upcoming Classes (6) + Active Quizzes (6) */}
        <div className="col-span-12 xl:col-span-6">
          <Card className="h-full">
            <CardHeader
              title="Upcoming Classes"
              description="Next scheduled sessions for your batch"
              action={
                <Link
                  href="/student/timetable"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline"
                >
                  Full timetable <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
            {upcomingClasses.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={CalendarClock}
                  title="No upcoming classes yet"
                  description="Scheduled classes for your enrolled batch will appear here with IST timings and room details."
                />
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--border-rule)]">
                {upcomingClasses.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-[14px] font-medium text-[var(--text-primary)]">
                        {c.subject_name}
                      </p>
                      <p className="font-mono-num text-[12px] text-[var(--text-tertiary)]">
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
                    <Badge tone={c.status === 'CANCELLED' ? 'danger' : 'info'} dot>
                      {c.status === 'CANCELLED' ? 'Cancelled' : 'Scheduled'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="col-span-12 xl:col-span-6">
          <Card className="h-full">
            <CardHeader
              title="Active Quizzes"
              description="Open timed MCQ assessments"
              action={
                <Link
                  href="/student/quizzes"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline"
                >
                  Open quizzes <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
            {activeQuizzes.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={HelpCircle}
                  title="No active quizzes open"
                  description="When teachers publish a timed MCQ quiz for your cohort, you can attempt it directly here."
                />
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--border-rule)]">
                {activeQuizzes.map((q) => (
                  <li key={q.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-[14px] font-medium text-[var(--text-primary)]">
                        {q.title}
                      </p>
                      <p className="text-[12px] text-[var(--text-tertiary)]">
                        {q.subject_name} &middot;{' '}
                        <span className="font-mono-num">{q.duration_minutes} mins</span>
                      </p>
                    </div>
                    <Link
                      href="/student/quizzes"
                      className="portal-btn h-9 bg-[var(--accent-btn)] px-3.5 text-[var(--accent-btn-fg)] hover:bg-[var(--accent-btn-hover)]"
                    >
                      Attempt
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Bottom quick access row */}
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Active Materials"
            value={String(activeMaterials)}
            note="Protected view-only library"
            icon={FolderLock}
            tone="info"
            href="/student/materials"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Pending School Marks"
            value={String(pendingSchoolMarks)}
            note="Awaiting verification"
            icon={ClipboardCheck}
            tone={pendingSchoolMarks > 0 ? 'gold' : 'green'}
            href="/student/school-marks"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Announcements"
            value={String(unreadAnnouncements)}
            note="Unread notices"
            icon={Megaphone}
            tone={unreadAnnouncements > 0 ? 'gold' : 'default'}
            href="/student/announcements"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Session Protection"
            value="Single-Device"
            note="Active on this browser"
            icon={ShieldCheck}
            tone="green"
            href="/student/results"
          />
        </div>

        <div className="col-span-12">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--border-rule)] bg-[var(--bg-surface)] px-5 py-3.5 text-[12px] text-[var(--text-secondary)]">
            <span className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Signing in on another device automatically signs out this session to protect your
              account, quizzes, and materials.
            </span>
            <Link
              href="/student/results"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              View analytics &amp; rank
            </Link>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
