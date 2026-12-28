import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminEnquiriesPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Admissions Enquiries"
      subtitle="Review public website enquiries across NEW → CONTACTED → ENROLLED → CLOSED."
      navItems={ADMIN_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
        Enquiry pipeline API (
        <code className="font-mono-num">GET / PATCH /api/admin/enquiries</code>) is live. Connect
        Supabase cloud credentials to load submitted public enquiries.
      </div>
    </PortalShell>
  );
}
