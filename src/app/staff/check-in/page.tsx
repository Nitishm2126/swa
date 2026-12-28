import { PortalShell } from '@/components/portal-shell';
import { StaffCheckInScanner } from '@/components/staff-checkin-scanner';
import { STAFF_NAV } from '@/components/staff-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StaffCheckInPage() {
  const { profile } = await requireRole(['STAFF', 'ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="QR Check-In"
      subtitle="Scan the Admin desk QR once daily — automatically opens your assigned batch attendance roster."
      navItems={STAFF_NAV}
    >
      <StaffCheckInScanner />
    </PortalShell>
  );
}
