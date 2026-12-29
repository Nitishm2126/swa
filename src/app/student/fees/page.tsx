import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StudentFeesPage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Fees & Non-GST Receipts"
      subtitle="View your tuition fee ledger, balance, and download immutable issued receipts."
      navItems={STUDENT_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
        Recorded fee plans, partial payments, and downloadable non-GST receipts will appear here.
      </div>
    </PortalShell>
  );
}
