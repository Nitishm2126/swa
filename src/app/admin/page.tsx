import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  IndianRupee,
  Layers,
  MessageSquareMore,
  ScrollText,
  UserCheck,
  Users,
} from 'lucide-react';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardHeader } from '@/components/ui/card';
import { MetricBar } from '@/components/ui/data-viz';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

interface TodaySessionRow {
  id: string;
  starts_at: string;
  ends_at: string;
  room: string | null;
  status: string;
  batch_name: string;
  subject_name: string;
  staff_name: string;
  attendance_count: number;
}

interface BatchCapacityRow {
  id: string;
  name: string;
  code: string;
  capacity: number;
  enrolled: number;
}

interface EnquiryCountRow {
  status: string;
  cnt: number;
}

interface AcademicYearRow {
  label: string;
  starts_on: string;
  ends_on: string;
}

interface AuditRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
  actor_name: string | null;
  actor_username: string | null;
}

function formatIstTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatDateShort(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function relativeTime(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
  });
}

function humanActionSentence(row: AuditRow): string {
  const who = row.actor_name ?? (row.actor_username ? `@${row.actor_username}` : 'System');
  const action = row.action.toLowerCase().replaceAll('_', ' ');
  const where = row.entity_type.toLowerCase().replaceAll('_', ' ');
  return `${who} ${action} on ${where} (${row.entity_id.slice(0, 8)})`;
}

function sessionStatusBadge(status: string): { label: string; tone: BadgeTone } {
  switch (status) {
    case 'COMPLETED':
      return { label: 'Completed', tone: 'success' };
    case 'CANCELLED':
      return { label: 'Cancelled', tone: 'danger' };
    case 'RESCHEDULED':
      return { label: 'Rescheduled', tone: 'warning' };
    default:
      return { label: 'Scheduled', tone: 'info' };
  }
}

export default async function AdminDashboardPage() {
  const { profile } = await requireRole(['ADMIN']);
  const db = getDb();

  const now = new Date();
  const nowMs = now.getTime();
  const todayIst = getIstDateAndTime(now).dateStr;
  const monthStart = `${todayIst.slice(0, 7)}-01`;
  const sevenDaysAgoIso = new Date(nowMs - 7 * 86_400_000).toISOString();
  const todayStartUtc = new Date(`${todayIst}T00:00:00+05:30`).toISOString();
  const todayEndUtc = new Date(`${todayIst}T23:59:59+05:30`).toISOString();

  let activeStudents = 0;
  let newStudentsThisWeek = 0;
  let activeStaff = 0;
  let totalBatches = 0;
  let newEnquiries = 0;
  let pendingVerifications = 0;
  let lateStaffToday = 0;
  let overdueOrPartialFees = 0;
  let pendingFees = 0;
  let monthlyCollected = 0;
  let todaySessions: TodaySessionRow[] = [];
  let batchesWithoutAttendance = 0;
  let batchCapacities: BatchCapacityRow[] = [];
  const enquiryCounts: Record<string, number> = {
    NEW: 0,
    CONTACTED: 0,
    ENROLLED: 0,
    CLOSED: 0,
  };
  let currentYear: AcademicYearRow | null = null;
  let recentAudit: AuditRow[] = [];

  if (db) {
    const [
      stRow,
      stWeekRow,
      sfRow,
      bRow,
      verRow,
      lateRow,
      feeSummaryRow,
      monthlyPayRow,
      todaySessRes,
      batchCapRes,
      enqGroupRes,
      yearRow,
      auditRes,
    ] = await Promise.all([
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM profiles WHERE role = 'STUDENT' AND status = 'ACTIVE'",
        )
        .first<{ cnt: number }>(),
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM profiles WHERE role = 'STUDENT' AND status = 'ACTIVE' AND created_at >= ?",
        )
        .bind(sevenDaysAgoIso)
        .first<{ cnt: number }>(),
      db
        .prepare("SELECT COUNT(*) AS cnt FROM profiles WHERE role = 'STAFF' AND status = 'ACTIVE'")
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT COUNT(*) AS cnt FROM batches WHERE is_archived = 0')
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
          `SELECT
             COALESCE(SUM(MAX(0, (f.base_amount - f.discount_amount) - COALESCE(p.paid, 0))), 0) AS pending,
             SUM(CASE WHEN f.status IN ('OVERDUE', 'PARTIAL') THEN 1 ELSE 0 END) AS flagged
           FROM fee_records f
           LEFT JOIN (
             SELECT fee_record_id, SUM(amount) AS paid FROM fee_payments GROUP BY fee_record_id
           ) p ON p.fee_record_id = f.id
           WHERE f.status IN ('DUE', 'PARTIAL', 'OVERDUE')`,
        )
        .first<{ pending: number; flagged: number | null }>(),
      db
        .prepare(
          'SELECT COALESCE(SUM(amount), 0) AS collected FROM fee_payments WHERE paid_on >= ?',
        )
        .bind(monthStart)
        .first<{ collected: number }>(),
      db
        .prepare(
          `SELECT s.id, s.starts_at, s.ends_at, s.room, s.status,
                  b.name AS batch_name, sub.name AS subject_name,
                  p.full_name AS staff_name,
                  (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = s.id) AS attendance_count
           FROM sessions s
           JOIN batches b ON b.id = s.batch_id
           JOIN subjects sub ON sub.id = s.subject_id
           JOIN profiles p ON p.id = s.staff_id
           WHERE s.starts_at >= ? AND s.starts_at <= ?
           ORDER BY s.starts_at ASC
           LIMIT 12`,
        )
        .bind(todayStartUtc, todayEndUtc)
        .all<TodaySessionRow>(),
      db
        .prepare(
          `SELECT b.id, b.name, b.code, b.capacity,
                  COUNT(be.id) AS enrolled
           FROM batches b
           LEFT JOIN batch_enrollments be ON be.batch_id = b.id AND be.left_at IS NULL
           WHERE b.is_archived = 0
           GROUP BY b.id
           ORDER BY enrolled DESC, b.name ASC
           LIMIT 6`,
        )
        .all<BatchCapacityRow>(),
      db
        .prepare('SELECT status, COUNT(*) AS cnt FROM enquiries GROUP BY status')
        .all<EnquiryCountRow>(),
      db
        .prepare(
          'SELECT label, starts_on, ends_on FROM academic_years WHERE is_current = 1 LIMIT 1',
        )
        .first<AcademicYearRow>(),
      db
        .prepare(
          `SELECT a.id, a.action, a.entity_type, a.entity_id, a.created_at,
                  p.full_name AS actor_name, p.username AS actor_username
           FROM audit_logs a
           LEFT JOIN profiles p ON p.id = a.actor_id
           ORDER BY a.created_at DESC
           LIMIT 6`,
        )
        .all<AuditRow>(),
    ]);

    activeStudents = stRow?.cnt ?? 0;
    newStudentsThisWeek = stWeekRow?.cnt ?? 0;
    activeStaff = sfRow?.cnt ?? 0;
    totalBatches = bRow?.cnt ?? 0;
    pendingVerifications = verRow?.cnt ?? 0;
    lateStaffToday = lateRow?.cnt ?? 0;
    pendingFees = Number(feeSummaryRow?.pending ?? 0);
    overdueOrPartialFees = Number(feeSummaryRow?.flagged ?? 0);
    monthlyCollected = Number(monthlyPayRow?.collected ?? 0);
    todaySessions = todaySessRes.results ?? [];
    batchCapacities = batchCapRes.results ?? [];
    currentYear = yearRow ?? null;
    recentAudit = auditRes.results ?? [];

    for (const r of enqGroupRes.results ?? []) {
      enquiryCounts[r.status] = Number(r.cnt ?? 0);
    }
    newEnquiries = enquiryCounts.NEW ?? 0;

    batchesWithoutAttendance = todaySessions.filter(
      (s) => s.status !== 'CANCELLED' && s.attendance_count === 0,
    ).length;
  }

  const feeTotalPool = monthlyCollected + pendingFees;
  const collectionSharePct =
    feeTotalPool > 0 ? Math.round((monthlyCollected / feeTotalPool) * 100) : null;

  // Build urgency-sorted Needs Attention queue purely from real DB state
  const attentionItems: Array<{
    id: string;
    label: string;
    count: number;
    tone: BadgeTone;
    href: string;
  }> = [];

  if (lateStaffToday > 0) {
    attentionItems.push({
      id: 'late-staff',
      label: 'Late staff check-ins today',
      count: lateStaffToday,
      tone: 'danger',
      href: '/admin/staff-qr',
    });
  }
  if (overdueOrPartialFees > 0) {
    attentionItems.push({
      id: 'overdue-fees',
      label: 'Overdue or partial fee records',
      count: overdueOrPartialFees,
      tone: 'danger',
      href: '/admin/fees',
    });
  }
  if (batchesWithoutAttendance > 0) {
    attentionItems.push({
      id: 'missing-attendance',
      label: "Today's sessions without attendance",
      count: batchesWithoutAttendance,
      tone: 'warning',
      href: '/admin/sessions',
    });
  }
  if (pendingVerifications > 0) {
    attentionItems.push({
      id: 'pending-marks',
      label: 'Pending school marks to verify',
      count: pendingVerifications,
      tone: 'warning',
      href: '/admin/progress',
    });
  }
  if (newEnquiries > 0) {
    attentionItems.push({
      id: 'new-enquiries',
      label: 'New admissions enquiries',
      count: newEnquiries,
      tone: 'info',
      href: '/admin/enquiries',
    });
  }

  // Enquiry pipeline totals
  const totalEnquiries =
    (enquiryCounts.NEW ?? 0) +
    (enquiryCounts.CONTACTED ?? 0) +
    (enquiryCounts.ENROLLED ?? 0) +
    (enquiryCounts.CLOSED ?? 0);

  // Academic year progress
  let yearDaysElapsed = 0;
  let yearDaysTotal = 0;
  let yearProgressPct = 0;
  if (currentYear) {
    const startMs = new Date(`${currentYear.starts_on}T00:00:00+05:30`).getTime();
    const endMs = new Date(`${currentYear.ends_on}T23:59:59+05:30`).getTime();
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
      yearDaysTotal = Math.max(1, Math.round((endMs - startMs) / 86_400_000));
      yearDaysElapsed = Math.max(
        0,
        Math.min(yearDaysTotal, Math.round((nowMs - startMs) / 86_400_000)),
      );
      yearProgressPct = Math.round((yearDaysElapsed / yearDaysTotal) * 100);
    }
  }

  const pipelineSegments = [
    { key: 'NEW', label: 'New', color: 'bg-[var(--status-info)]', count: enquiryCounts.NEW ?? 0 },
    {
      key: 'CONTACTED',
      label: 'Contacted',
      color: 'bg-[var(--status-warn)]',
      count: enquiryCounts.CONTACTED ?? 0,
    },
    {
      key: 'ENROLLED',
      label: 'Enrolled',
      color: 'bg-[var(--status-ok)]',
      count: enquiryCounts.ENROLLED ?? 0,
    },
    {
      key: 'CLOSED',
      label: 'Closed',
      color: 'bg-[var(--text-tertiary)]',
      count: enquiryCounts.CLOSED ?? 0,
    },
  ];

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Overview"
      subtitle={`Live operational snapshot for ${todayIst} IST across sessions, attendance, fees, enquiries, and system activity.`}
      navItems={ADMIN_NAV}
    >
      <div className="grid grid-cols-12 gap-3 sm:gap-4">
        {/* Row 1: KPI Strip (4 cards, 2x2 at 390px, 4-col at lg+) */}
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Active Students"
            value={String(activeStudents)}
            comparison={newStudentsThisWeek > 0 ? `+${newStudentsThisWeek} this week` : undefined}
            note={`${totalBatches} active batch(es)`}
            icon={Users}
            tone="info"
            href="/admin/students"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Active Staff"
            value={String(activeStaff)}
            note={`${lateStaffToday} late check-in(s) today`}
            icon={UserCheck}
            tone="green"
            href="/admin/staff"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="Pending Fees"
            value={`₹${pendingFees.toLocaleString('en-IN')}`}
            note={`₹${monthlyCollected.toLocaleString('en-IN')} collected this month`}
            icon={IndianRupee}
            tone="gold"
            href="/admin/fees"
            progressPct={collectionSharePct}
            progressTone="green"
          />
        </div>
        <div className="col-span-6 lg:col-span-3">
          <StatCard
            label="New Enquiries"
            value={String(newEnquiries)}
            note={`${totalEnquiries} total in pipeline`}
            icon={MessageSquareMore}
            tone={newEnquiries > 0 ? 'crimson' : 'default'}
            href="/admin/enquiries"
          />
        </div>

        {/* Row 2: Today's Sessions (8 cols) + Needs Attention (4 cols) */}
        <div className="col-span-12 xl:col-span-8">
          <Card className="h-full">
            <CardHeader
              title="Today's Sessions"
              description={`Schedule for ${todayIst} (IST)`}
              action={
                <Link
                  href="/admin/sessions"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline"
                >
                  All sessions <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
            {todaySessions.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={CalendarClock}
                  title="No sessions scheduled today"
                  description="Classes scheduled for today will appear here in chronological order with live status."
                  action={
                    <Link
                      href="/admin/sessions"
                      className="portal-btn h-9 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      Open Timetable
                    </Link>
                  }
                />
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--border-rule)]">
                {todaySessions.map((s) => {
                  const startMs = new Date(s.starts_at).getTime();
                  const endMs = new Date(s.ends_at).getTime();
                  const isNow = s.status !== 'CANCELLED' && nowMs >= startMs && nowMs <= endMs;
                  const statusMeta = sessionStatusBadge(s.status);
                  return (
                    <li
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="w-24 shrink-0 font-mono-num text-[12px] text-[var(--text-secondary)]">
                          <p className="font-medium text-[var(--text-primary)]">
                            {formatIstTime(s.starts_at)}
                          </p>
                          <p className="text-[var(--text-tertiary)]">{formatIstTime(s.ends_at)}</p>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                              {s.batch_name} &middot; {s.subject_name}
                            </p>
                            {isNow && (
                              <Badge tone="success" dot>
                                Now
                              </Badge>
                            )}
                          </div>
                          <p className="truncate text-[12px] text-[var(--text-secondary)]">
                            {s.staff_name}
                            {s.room ? ` · ${s.room}` : ''}
                          </p>
                        </div>
                      </div>
                      <Badge tone={statusMeta.tone} dot>
                        {statusMeta.label}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="col-span-12 xl:col-span-4">
          <Card className="h-full">
            <CardHeader
              title="Needs Attention"
              description="Sorted by operational urgency"
              action={
                <Badge tone={attentionItems.length > 0 ? 'warning' : 'success'} mono>
                  {attentionItems.length}
                </Badge>
              }
            />
            {attentionItems.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={CheckCircle2}
                  tone="success"
                  title="All clear"
                  description="No late staff check-ins, overdue fees, unmarked sessions, pending marks, or new enquiries right now."
                />
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {attentionItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--border-rule)] bg-[var(--bg-canvas)] px-3.5 py-2.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 text-[13px] font-medium text-[var(--text-primary)]">
                        <AlertTriangle
                          className="h-4 w-4 shrink-0 text-[var(--status-warn)]"
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <Badge tone={item.tone} mono>
                        {item.count}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Row 3: Batch Capacity (4) + Enquiry Pipeline (4) + Academic Year (4) */}
        <div className="col-span-12 md:col-span-6 xl:col-span-4">
          <Card className="h-full">
            <CardHeader
              title="Batch Capacity"
              description="Enrolled vs configured capacity"
              action={
                <Link
                  href="/admin/batches"
                  className="text-[12px] font-medium text-[var(--accent)] hover:underline"
                >
                  Manage
                </Link>
              }
            />
            {batchCapacities.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={Layers}
                  title="No active batches"
                  description="Create your first batch in Batches & Timings to track enrollment capacity."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-3.5">
                {batchCapacities.map((b) => {
                  const pct = b.capacity > 0 ? Math.round((b.enrolled / b.capacity) * 100) : 0;
                  return (
                    <MetricBar
                      key={b.id}
                      label={b.name}
                      valueLabel={`${b.enrolled} / ${b.capacity} (${pct}%)`}
                      percentage={pct}
                      tone={pct >= 90 ? 'gold' : 'blue'}
                    />
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="col-span-12 md:col-span-6 xl:col-span-4">
          <Card className="h-full">
            <CardHeader
              title="Enquiry Pipeline"
              description={`${totalEnquiries} total enquiry record(s)`}
              action={
                <Link
                  href="/admin/enquiries"
                  className="text-[12px] font-medium text-[var(--accent)] hover:underline"
                >
                  View all
                </Link>
              }
            />
            <div className="mt-4">
              {totalEnquiries === 0 ? (
                <EmptyState
                  icon={MessageSquareMore}
                  title="No enquiries recorded"
                  description="Submitted admissions enquiries appear segmented by status here."
                />
              ) : (
                <>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    {pipelineSegments.map((seg) =>
                      seg.count > 0 ? (
                        <div
                          key={seg.key}
                          className={seg.color}
                          style={{ width: `${(seg.count / totalEnquiries) * 100}%` }}
                          title={`${seg.label}: ${seg.count}`}
                        />
                      ) : null,
                    )}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {pipelineSegments.map((seg) => (
                      <div
                        key={seg.key}
                        className="flex items-center justify-between rounded-[8px] border border-[var(--border-rule)] px-3 py-2 text-[12px]"
                      >
                        <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                          <span
                            className={`h-2 w-2 rounded-full ${seg.color}`}
                            aria-hidden="true"
                          />
                          {seg.label}
                        </span>
                        <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                          {seg.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>

        <div className="col-span-12 xl:col-span-4">
          <Card className="h-full">
            <CardHeader
              title="Academic Year"
              description="Current cycle progress"
              action={
                currentYear ? (
                  <Badge tone="info" mono>
                    {currentYear.label}
                  </Badge>
                ) : undefined
              }
            />
            {!currentYear ? (
              <div className="mt-4">
                <EmptyState
                  icon={ClipboardCheck}
                  title="No current academic year"
                  description="Mark an active academic year inside Academic Structure."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="font-mono-num text-[26px] font-semibold text-[var(--text-primary)]">
                    {currentYear.label}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                    {formatDateShort(currentYear.starts_on)} &ndash;{' '}
                    {formatDateShort(currentYear.ends_on)}
                  </p>
                </div>
                <MetricBar
                  label="Days Elapsed"
                  valueLabel={`${yearDaysElapsed} / ${yearDaysTotal} (${yearProgressPct}%)`}
                  percentage={yearProgressPct}
                  tone="blue"
                />
                <p className="text-[12px] text-[var(--text-tertiary)]">
                  {Math.max(0, yearDaysTotal - yearDaysElapsed)} day(s) remaining in the current
                  academic calendar.
                </p>
              </div>
            )}
          </Card>
        </div>

        {/* Row 4: Recent Activity (8 cols) + Exports (4 cols) */}
        <div className="col-span-12 xl:col-span-8">
          <Card className="h-full">
            <CardHeader
              title="Recent Activity"
              description="Latest 6 recorded audit events"
              action={
                <Link
                  href="/admin/audit-logs"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline"
                >
                  Audit Logs <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
            {recentAudit.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={ScrollText}
                  title="No activity logged yet"
                  description="Administrative, attendance, marks, and fee changes will be listed here automatically."
                />
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--border-rule)]">
                {recentAudit.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]"
                  >
                    <p className="min-w-0 flex-1 text-[var(--text-primary)]">
                      {humanActionSentence(row)}
                    </p>
                    <span className="shrink-0 font-mono-num text-[12px] text-[var(--text-tertiary)]">
                      {relativeTime(row.created_at, nowMs)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="col-span-12 xl:col-span-4">
          <Card className="h-full">
            <CardHeader title="Exports" description="Download operational CSV snapshots" />
            <div className="mt-4 space-y-2">
              {[
                { type: 'students', label: 'Export Students CSV' },
                { type: 'enquiries', label: 'Export Enquiries CSV' },
                { type: 'fees', label: 'Export Fees CSV' },
                { type: 'attendance', label: 'Export Attendance CSV' },
              ].map((exp) => (
                <a
                  key={exp.type}
                  href={`/api/admin/exports?type=${exp.type}`}
                  className="portal-btn h-10 w-full justify-between border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <span>{exp.label}</span>
                  <Download className="h-4 w-4 text-[var(--text-tertiary)]" aria-hidden="true" />
                </a>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-[var(--text-tertiary)]">
              Attendance export covers the current academic year.
            </p>
          </Card>
        </div>
      </div>
    </PortalShell>
  );
}
