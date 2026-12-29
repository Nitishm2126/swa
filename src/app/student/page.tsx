import Link from 'next/link';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { getDb } from '@/lib/db/d1';

export default async function StudentDashboardPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const db = getDb();

  let attendancePct: number | null = null;
  let activeMaterials = 0;
  let pendingSchoolMarks = 0;
  let feeDueTotal = 0;

  if (db) {
    const [attRes, matRow, schRow, feeRow] = await Promise.all([
      db
        .prepare('SELECT status FROM attendance_records WHERE student_id = ? LIMIT 200')
        .bind(userId)
        .all<{ status: string }>(),
      db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM material_entitlements
           WHERE profile_id = ? AND status = 'ACTIVE' AND expires_at > ?`,
        )
        .bind(userId, new Date().toISOString())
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
    ]);

    const att = attRes.results ?? [];
    if (att.length > 0) {
      const ok = att.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      attendancePct = Math.round((ok / att.length) * 100);
    }
    activeMaterials = matRow?.cnt ?? 0;
    pendingSchoolMarks = schRow?.cnt ?? 0;
    feeDueTotal = Number(feeRow?.pending ?? 0);
  }

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title={`Welcome, ${profile.full_name}`}
      subtitle="Personal academic dashboard — attendance, timetable, results, protected quizzes, study materials, and fee receipts."
      navItems={STUDENT_NAV}
    >
      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Link
          href="/student/attendance"
          className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 hover:border-[var(--brand-blue)]"
        >
          <p className="text-xs uppercase text-[var(--text-muted)]">Attendance</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold">
            {attendancePct !== null ? `${attendancePct}%` : '—'}
          </p>
        </Link>
        <Link
          href="/student/materials"
          className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 hover:border-[var(--brand-blue)]"
        >
          <p className="text-xs uppercase text-[var(--text-muted)]">Active Materials</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold">{activeMaterials}</p>
        </Link>
        <Link
          href="/student/school-marks"
          className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 hover:border-[var(--brand-blue)]"
        >
          <p className="text-xs uppercase text-[var(--text-muted)]">Pending Marks</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--brand-gold)]">
            {pendingSchoolMarks}
          </p>
        </Link>
        <Link
          href="/student/fees"
          className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-4 hover:border-[var(--brand-blue)]"
        >
          <p className="text-xs uppercase text-[var(--text-muted)]">Fee Balance</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold">
            ₹{feeDueTotal.toLocaleString('en-IN')}
          </p>
        </Link>
      </div>

      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Single-device session active
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Signing in on another device automatically signs out this session to protect your account
          and assigned study materials. Use the sidebar to check attendance, marks, quizzes, and
          receipts.
        </p>
      </div>
    </PortalShell>
  );
}
