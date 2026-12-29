import Link from 'next/link';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default async function StudentDashboardPage() {
  const { userId, profile } = await requireRole(['STUDENT']);
  const supabase = await createSupabaseServerClient();

  let attendancePct: number | null = null;
  let activeMaterials = 0;
  let pendingSchoolMarks = 0;
  let feeDueTotal = 0;

  if (supabase) {
    const [{ data: attRows }, { count: matCount }, { count: schCount }, { data: feeRows }] =
      await Promise.all([
        supabase.from('attendance_records').select('status').eq('student_id', userId).limit(200),
        supabase
          .from('material_entitlements')
          .select('*', { count: 'exact', head: true })
          .eq('profile_id', userId)
          .eq('status', 'ACTIVE')
          .gt('expires_at', new Date().toISOString()),
        supabase
          .from('student_marks')
          .select('*', { count: 'exact', head: true })
          .eq('student_id', userId)
          .eq('origin', 'SCHOOL')
          .eq('verification_status', 'PENDING'),
        supabase
          .from('fee_records')
          .select('base_amount, discount_amount, fee_payments(amount)')
          .eq('student_id', userId)
          .in('status', ['DUE', 'PARTIAL', 'OVERDUE']),
      ]);

    const att = attRows ?? [];
    if (att.length > 0) {
      const ok = att.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      attendancePct = Math.round((ok / att.length) * 100);
    }
    activeMaterials = matCount ?? 0;
    pendingSchoolMarks = schCount ?? 0;
    for (const row of feeRows ?? []) {
      const net = Number(row.base_amount) - Number(row.discount_amount);
      const payments = (row.fee_payments as Array<{ amount: number }> | null) ?? [];
      const paid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
      feeDueTotal += Math.max(0, net - paid);
    }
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
