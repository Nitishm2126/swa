import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminMaterialsPanel } from '@/components/admin-materials-panel';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminMaterialsPage() {
  const { profile } = await requireRole(['ADMIN']);
  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="E-Materials & Access Entitlements"
      subtitle="Publish view-only study resources and grant, extend, or revoke time-limited WhatsApp-verified access."
      navItems={ADMIN_NAV}
    >
      <AdminMaterialsPanel />
    </PortalShell>
  );
}
