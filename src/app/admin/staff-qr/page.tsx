import { AdminQrDisplay } from '@/components/admin-qr-display';
import { ADMIN_NAV } from '@/components/admin-nav';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminStaffQrPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Staff QR Check-In Desk"
      subtitle="Rotating HMAC-signed QR code for daily staff check-in with automatic late-arrival flagging."
      navItems={ADMIN_NAV}
    >
      <AdminQrDisplay />
    </PortalShell>
  );
}
