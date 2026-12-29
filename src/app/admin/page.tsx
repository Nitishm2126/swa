import Link from 'next/link';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function AdminDashboardPage() {
  const { profile } = await requireRole(['ADMIN']);
  const db = getDb();

  let activeStudents = 0;
  let activeStaff = 0;
  let totalBatches = 0;
  let newEnquiries = 0;
  let pendingVerifications = 0;
  let lateStaffToday = 0;
  let pendingFees = 0;
  let defaultBatchSlot = '6:00 PM – 8:00 PM';
  let staffCutoff = '18:10';
  const todayIst = getIstDateAndTime(new Date()).dateStr;

  if (db) {
    const [stRow, sfRow, bRow, enqRow, verRow, lateRow, feeRes, settingsRow] = await Promise.all([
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
          'SELECT default_batch_timing, default_staff_cutoff_time FROM academy_settings WHERE id = 1',
        )
        .first<{ default_batch_timing: string; default_staff_cutoff_time: string }>(),
    ]);

    activeStudents = stRow?.cnt ?? 0;
    activeStaff = sfRow?.cnt ?? 0;
    totalBatches = bRow?.cnt ?? 0;
    newEnquiries = enqRow?.cnt ?? 0;
    pendingVerifications = verRow?.cnt ?? 0;
    lateStaffToday = lateRow?.cnt ?? 0;
    pendingFees = Number(feeRes?.pending ?? 0);

    if (settingsRow) {
      defaultBatchSlot = settingsRow.default_batch_timing || defaultBatchSlot;
      staffCutoff = settingsRow.default_staff_cutoff_time || staffCutoff;
    }
  }

  const cards = [
    {
      label: 'Active Students',
      value: String(activeStudents),
      note: `${totalBatches} active batch(es)`,
    },
    {
      label: 'Active Staff',
      value: String(activeStaff),
      note: `${lateStaffToday} late check-in(s) today`,
    },
    {
      label: 'Pending Fees',
      value: `₹${pendingFees.toLocaleString('en-IN')}`,
      note: 'Due / partial / overdue',
    },
    {
      label: 'New Enquiries',
      value: String(newEnquiries),
      note: `${pendingVerifications} school mark(s) pending`,
    },
  ];

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Academy Overview"
      subtitle="Live Cloudflare D1 KPIs — batches, students, staff QR check-in with late flagging, fees, enquiries, and exports."
      navItems={ADMIN_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-5"
          >
            <p className="text-xs font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {card.label}
            </p>
            <p className="mt-2 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{card.note}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Operations Snapshot
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Default batch timing: <strong className="font-mono-num">{defaultBatchSlot}</strong>{' '}
              &middot; Staff late cutoff:{' '}
              <strong className="font-mono-num">{staffCutoff} IST</strong> (editable in{' '}
              <Link href="/admin/settings" className="text-[var(--brand-blue)] underline">
                Academy Settings
              </Link>
              ).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['students', 'enquiries', 'fees', 'attendance'] as const).map((type) => (
              <a
                key={type}
                href={`/api/admin/exports?type=${type}`}
                className="inline-flex h-9 items-center rounded-md border border-[var(--border-strong)] px-3 font-mono-num text-xs font-medium capitalize text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Export {type} CSV
              </a>
            ))}
          </div>
        </div>
      </section>
    </PortalShell>
  );
}
