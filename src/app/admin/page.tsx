import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CheckSquare,
  ClipboardCheck,
  Download,
  HelpCircle,
  IndianRupee,
  MessageSquareMore,
  QrCode,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { Badge } from '@/components/ui/badge';
import { AttendanceRing, MetricBar } from '@/components/ui/data-viz';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function AdminDashboardPage() {
  const { profile } = await requireRole(['ADMIN']);
  const db = getDb();

  let activeStudents = 0;
  let activeStaff = 0;
  let totalBatches = 0;
  let todaySessionsCount = 0;
  let newEnquiries = 0;
  let pendingVerifications = 0;
  let lateStaffToday = 0;
  let pendingFees = 0;
  let monthlyCollected = 0;
  let todayAttPct: number | null = null;
  let thirtyDayAttPct: number | null = null;
  let recentQuizzes: Array<{
    id: string;
    quiz_title: string;
    student_name: string;
    score: number | null;
    max_score: number | null;
    submitted_at: string;
  }> = [];
  let defaultBatchSlot = '6:00 PM – 8:00 PM';
  let staffCutoff = '18:10';

  const todayIst = getIstDateAndTime(new Date()).dateStr;
  const monthStart = `${todayIst.slice(0, 7)}-01`;
  const thirtyDaysAgoIso = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const todayStartUtc = new Date(`${todayIst}T00:00:00+05:30`).toISOString();
  const todayEndUtc = new Date(`${todayIst}T23:59:59+05:30`).toISOString();

  if (db) {
    const [
      stRow,
      sfRow,
      bRow,
      todaySessRow,
      enqRow,
      verRow,
      lateRow,
      feeRes,
      monthlyPayRow,
      todayAttRows,
      thirtyAttRows,
      recentQuizRes,
      settingsRow,
    ] = await Promise.all([
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM profiles WHERE role = 'STUDENT' AND status = 'ACTIVE'",
        )
        .first<{ cnt: number }>(),
      db
        .prepare("SELECT COUNT(*) AS cnt FROM profiles WHERE role = 'STAFF' AND status = 'ACTIVE'")
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT COUNT(*) AS cnt FROM batches WHERE is_archived = 0')
        .first<{ cnt: number }>(),
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM sessions WHERE starts_at >= ? AND starts_at <= ? AND status != 'CANCELLED'",
        )
        .bind(todayStartUtc, todayEndUtc)
        .first<{ cnt: number }>(),
      db
        .prepare("SELECT COUNT(*) AS cnt FROM enquiries WHERE status = 'NEW'")
        .first<{ cnt: number }>(),
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM student_marks WHERE origin = 'SCHOOL' AND verification_status = 'PENDING'",
        )
        .first<{ cnt: number }>(),
      db
        .prepare(
          'SELECT COUNT(*) AS cnt FROM staff_attendance_records WHERE check_date = ? AND is_late = 1',
        )
        .bind(todayIst)
        .first<{ cnt: number }>(),
      db
        .prepare(
          `SELECT COALESCE(SUM(MAX(0, (f.base_amount - f.discount_amount) - COALESCE(p.paid, 0))), 0) AS pending
           FROM fee_records f
           LEFT JOIN (
             SELECT fee_record_id, SUM(amount) AS paid FROM fee_payments GROUP BY fee_record_id
           ) p ON p.fee_record_id = f.id
           WHERE f.status IN ('DUE', 'PARTIAL', 'OVERDUE')`,
        )
        .first<{ pending: number }>(),
      db
        .prepare(
          'SELECT COALESCE(SUM(amount), 0) AS collected FROM fee_payments WHERE paid_on >= ?',
        )
        .bind(monthStart)
        .first<{ collected: number }>(),
      db
        .prepare(
          `SELECT status FROM attendance_records WHERE recorded_at >= ? AND recorded_at <= ?`,
        )
        .bind(todayStartUtc, todayEndUtc)
        .all<{ status: string }>(),
      db
        .prepare('SELECT status FROM attendance_records WHERE recorded_at >= ?')
        .bind(thirtyDaysAgoIso)
        .all<{ status: string }>(),
      db
        .prepare(
          `SELECT qa.id, q.title AS quiz_title, p.full_name AS student_name,
                  qa.score, qa.max_score, qa.submitted_at
           FROM quiz_attempts qa
           JOIN quizzes q ON q.id = qa.quiz_id
           JOIN profiles p ON p.id = qa.student_id
           WHERE qa.submitted_at IS NOT NULL
           ORDER BY qa.submitted_at DESC
           LIMIT 5`,
        )
        .all<{
          id: string;
          quiz_title: string;
          student_name: string;
          score: number | null;
          max_score: number | null;
          submitted_at: string;
        }>(),
      db
        .prepare(
          'SELECT default_batch_timing, default_staff_cutoff_time FROM academy_settings WHERE id = 1',
        )
        .first<{ default_batch_timing: string; default_staff_cutoff_time: string }>(),
    ]);

    activeStudents = stRow?.cnt ?? 0;
    activeStaff = sfRow?.cnt ?? 0;
    totalBatches = bRow?.cnt ?? 0;
    todaySessionsCount = todaySessRow?.cnt ?? 0;
    newEnquiries = enqRow?.cnt ?? 0;
    pendingVerifications = verRow?.cnt ?? 0;
    lateStaffToday = lateRow?.cnt ?? 0;
    pendingFees = Number(feeRes?.pending ?? 0);
    monthlyCollected = Number(monthlyPayRow?.collected ?? 0);

    const tAtt = todayAttRows.results ?? [];
    if (tAtt.length > 0) {
      const ok = tAtt.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      todayAttPct = Math.round((ok / tAtt.length) * 100);
    }

    const mAtt = thirtyAttRows.results ?? [];
    if (mAtt.length > 0) {
      const ok = mAtt.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      thirtyDayAttPct = Math.round((ok / mAtt.length) * 100);
    }

    recentQuizzes = recentQuizRes.results ?? [];

    if (settingsRow) {
      defaultBatchSlot = settingsRow.default_batch_timing || defaultBatchSlot;
      staffCutoff = settingsRow.default_staff_cutoff_time || staffCutoff;
    }
  }

  const feeTotalPool = monthlyCollected + pendingFees;
  const collectionSharePct =
    feeTotalPool > 0 ? Math.round((monthlyCollected / feeTotalPool) * 100) : 100;

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Academy Overview"
      subtitle="Live operational snapshot across students, faculty check-ins, attendance, fees, enquiries, and assessments."
      navItems={ADMIN_NAV}
    >
      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Students"
          value={String(activeStudents)}
          note={`${totalBatches} active batch(es)`}
          icon={Users}
          tone="blue"
          href="/admin/students"
        />
        <StatCard
          label="Active Staff"
          value={String(activeStaff)}
          note={`${lateStaffToday} late check-in(s) today`}
          icon={UserCheck}
          tone="green"
          href="/admin/staff"
        />
        <StatCard
          label="Attendance (30-Day)"
          value={thirtyDayAttPct !== null ? `${thirtyDayAttPct}%` : '—'}
          note={`Today: ${todayAttPct !== null ? `${todayAttPct}%` : 'No logs'} · ${todaySessionsCount} session(s) today`}
          icon={CheckSquare}
          tone="blue"
          href="/admin/sessions"
          progressPct={thirtyDayAttPct}
        />
        <StatCard
          label="Pending Fees"
          value={`₹${pendingFees.toLocaleString('en-IN')}`}
          note={`₹${monthlyCollected.toLocaleString('en-IN')} collected this month`}
          icon={IndianRupee}
          tone="gold"
          href="/admin/fees"
          progressPct={collectionSharePct}
        />
      </div>

      {/* Operations Health & Live Visualization Strip */}
      <section className="surface-card mt-6 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] pb-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              Academy Health &amp; Collections
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Real-time metrics calculated directly from D1 records ({todayIst} IST)
            </p>
          </div>
          <Link
            href="/admin/settings"
            className="btn-press rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Edit Timing &amp; Cutoff
          </Link>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-[auto_1fr_1fr] md:items-center">
          <div className="flex items-center gap-4 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 p-4">
            <AttendanceRing percentage={thirtyDayAttPct} label="30-day attendance" size={76} />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                30-Day Attendance
              </p>
              <p className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                {thirtyDayAttPct !== null
                  ? `${thirtyDayAttPct}% Present/Late`
                  : 'No attendance yet'}
              </p>
              <p className="mt-0.5 font-mono-num text-xs text-[var(--text-secondary)]">
                Default batch: {defaultBatchSlot}
              </p>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 p-4">
            <MetricBar
              label="Monthly Collected vs Pending Pool"
              valueLabel={`₹${monthlyCollected.toLocaleString('en-IN')} / ₹${feeTotalPool.toLocaleString('en-IN')}`}
              percentage={collectionSharePct}
              tone="green"
            />
            <MetricBar
              label="Staff Cutoff Threshold (IST)"
              valueLabel={`${staffCutoff} IST`}
              percentage={lateStaffToday === 0 ? 100 : Math.max(15, 100 - lateStaffToday * 20)}
              tone={lateStaffToday === 0 ? 'blue' : 'gold'}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/admin/enquiries"
              className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 p-3.5 transition-colors hover:border-[var(--border-strong)]"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                New Enquiries
              </p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--brand-crimson)]">
                {newEnquiries}
              </p>
            </Link>
            <Link
              href="/admin/progress"
              className="rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 p-3.5 transition-colors hover:border-[var(--border-strong)]"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Pending Marks
              </p>
              <p className="mt-1 font-mono-num text-xl font-bold text-[var(--brand-gold)]">
                {pendingVerifications}
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Operations + Recent Quiz Submissions */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-4">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                Quick Operations
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Jump directly into daily workflows and CSV exports
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              {
                href: '/admin/staff-qr',
                icon: QrCode,
                title: 'Desk QR Display',
                desc: 'Rotating 15s staff check-in token',
                tone: 'text-[var(--brand-blue)] dark:text-[#93c5fd] bg-[var(--brand-blue-soft)]',
              },
              {
                href: '/admin/students',
                icon: UserPlus,
                title: 'Onboard Students',
                desc: 'Single add or dry-run CSV import',
                tone: 'text-[var(--status-ok)] bg-[var(--status-ok-soft)]',
              },
              {
                href: '/admin/enquiries',
                icon: MessageSquareMore,
                title: 'Admissions Enquiries',
                desc: `${newEnquiries} new awaiting callback`,
                tone: 'text-[var(--brand-crimson)] bg-[var(--brand-crimson-soft)]',
              },
              {
                href: '/admin/sessions',
                icon: CalendarClock,
                title: 'Class Schedule',
                desc: `${todaySessionsCount} active session(s) today`,
                tone: 'text-[var(--brand-gold)] bg-[var(--brand-gold-soft)]',
              },
            ].map(({ href, icon: Icon, title, desc, tone }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-start gap-3 rounded-xl border border-[var(--border-rule)] bg-[var(--bg-canvas)]/70 p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
              >
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-between gap-2 text-sm font-bold text-[var(--text-primary)]">
                    <span>{title}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </p>
                  <p className="mt-1 text-xs leading-snug text-[var(--text-secondary)]">{desc}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <ClipboardCheck className="h-4 w-4 text-[var(--brand-gold)]" aria-hidden="true" />
              CSV Reports:
            </span>

            <div className="flex flex-wrap gap-1.5">
              {(['students', 'enquiries', 'fees', 'attendance'] as const).map((type) => (
                <a
                  key={type}
                  href={`/api/admin/exports?type=${type}`}
                  className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-num text-[11px] font-semibold capitalize text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <Download className="h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
                  {type}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Quiz Submissions */}
        <section className="surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-4">
            <div className="flex items-center gap-2">
              <HelpCircle
                className="h-4 w-4 text-[var(--brand-blue)] dark:text-[#93c5fd]"
                aria-hidden="true"
              />
              <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                Recent Quiz Submissions
              </h2>
            </div>
            <Badge tone="green" dot mono>
              Live
            </Badge>
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={HelpCircle}
                title="No quiz submissions yet"
                description="Student quiz attempts will appear here automatically once batches complete published assessments."
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--border-rule)]">
              {recentQuizzes.map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {q.student_name}
                    </p>
                    <p className="truncate text-xs text-[var(--text-secondary)]">{q.quiz_title}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone="blue" mono>
                      {q.score ?? 0} / {q.max_score ?? 0}
                    </Badge>
                    <p className="mt-1 font-mono-num text-[10px] text-[var(--text-muted)]">
                      {new Date(q.submitted_at).toLocaleDateString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        day: '2-digit',
                        month: 'short',
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PortalShell>
  );
}
