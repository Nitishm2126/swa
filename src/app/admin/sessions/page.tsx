import { ADMIN_NAV } from '@/components/admin-nav';
import { AdminSessionsPanel } from '@/components/admin-sessions-panel';
import { PortalShell } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';

export default async function AdminSessionsPage() {
  const { profile } = await requireRole(['ADMIN']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Sessions & Timetable"
      subtitle="Schedule classes with automatic faculty and room overlap checks, and update cancelled or rescheduled sessions."
      navItems={ADMIN_NAV}
    >
      <AdminSessionsPanel />
    </PortalShell>
  );
}
