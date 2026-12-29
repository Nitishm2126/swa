import Link from 'next/link';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { getIstDateAndTime } from '@/lib/attendance/late';
import { requireRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default async function AdminDashboardPage() {
  const { profile } = await requireRole(['ADMIN']);
  const supabase = await createSupabaseServerClient();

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

  if (supabase) {
    const [stCount, sfCount, bCount, enqCount, verCount, lateCount, feeRows, settingsRow] =
      await Promise.all([
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'STUDENT')
          .eq('status', 'ACTIVE'),
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'STAFF')
          .eq('status', 'ACTIVE'),
        supabase
          .from('batches')
          .select('*', { count: 'exact', head: true })
          .eq('is_archived', false),
        supabase.from('enquiries').select('*', { count: 'exact', head: true }).eq('status', 'NEW'),
        supabase
          .from('student_marks')
          .select('*', { count: 'exact', head: true })
          .eq('origin', 'SCHOOL')
          .eq('verification_status', 'PENDING'),
        supabase
          .from('staff_attendance_records')
          .select('*', { count: 'exact', head: true })
          .eq('check_date', todayIst)
          .eq('is_late', true),
        supabase
          .from('fee_records')
          .select('base_amount, discount_amount, fee_payments(amount)')
          .in('status', ['DUE', 'PARTIAL', 'OVERDUE']),
        supabase
          .from('academy_settings')
          .select('default_batch_timing, default_staff_cutoff_time')
          .eq('id', 1)
          .maybeSingle(),
      ]);

    activeStudents = stCount.count ?? 0;
    activeStaff = sfCount.count ?? 0;
    totalBatches = bCount.count ?? 0;
    newEnquiries = enqCount.count ?? 0;
    pendingVerifications = verCount.count ?? 0;
    lateStaffToday = lateCount.count ?? 0;

    for (const row of feeRows.data ?? []) {
      const net = Number(row.base_amount) - Number(row.discount_amount);
      const payments = (row.fee_payments as Array<{ amount: number }> | null) ?? [];
      const paid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
      pendingFees += Math.max(0, net - paid);
    }

    if (settingsRow.data) {
      defaultBatchSlot = settingsRow.data.default_batch_timing || defaultBatchSlot;
      staffCutoff = settingsRow.data.default_staff_cutoff_time || staffCutoff;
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
      subtitle="Live database KPIs — batches, students, staff QR check-in with late flagging, fees, enquiries, and exports."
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
