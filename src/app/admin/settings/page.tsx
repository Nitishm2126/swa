import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminSettingsForm } from '@/components/admin-settings-form';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminSettingsPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Academy Settings"
      subtitle="Editable receipt signatory, address, default batch timings, and staff late check-in cutoff."
      navItems={ADMIN_NAV}
    >
      <AdminSettingsForm />
    </PortalShell>
  );
}
