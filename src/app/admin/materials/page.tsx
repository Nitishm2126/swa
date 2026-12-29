import { ADMIN_NAV } from '@/components/admin-nav';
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
      subtitle="Upload metadata to private storage, set expiry windows, and grant/extend/revoke WhatsApp-verified access."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-4 rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
        <p>
          Live APIs wired: <code className="font-mono-num">GET/POST /api/admin/materials</code> and{' '}
          <code className="font-mono-num">GET/POST/PATCH /api/admin/entitlements</code>.
        </p>
        <p>
          Every granted entitlement requires an explicit{' '}
          <code className="font-mono-num">expires_at</code> timestamp and records{' '}
          <code className="font-mono-num">source = MANUAL_WHATSAPP</code> (or{' '}
          <code className="font-mono-num">RAZORPAY</code> in Phase 5b).
        </p>
      </div>
    </PortalShell>
  );
}
