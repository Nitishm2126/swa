import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminStaffPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Staff & Batch Assignments"
      subtitle="Create staff accounts and assign them to batches and subjects (POST /api/admin/staff)."
      navItems={ADMIN_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
        Staff provisioning API (<code className="font-mono-num">GET / POST /api/admin/staff</code>)
        is live. Connect Supabase cloud credentials to manage live teachers and batch assignments.
      </div>
    </PortalShell>
  );
}
