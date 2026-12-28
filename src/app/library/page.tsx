import { ContentGuard } from '@/components/content-guard';
import { PortalShell, type PortalNavItem } from '@/components/portal-shell';
import { requireRole } from '@/lib/auth/session';
import { buildForensicWatermark } from '@/lib/security/hmac';

const LIBRARY_NAV: PortalNavItem[] = [{ label: 'My Materials', href: '/library', status: 'live' }];

export default async function BuyerLibraryPage() {
  const { profile } = await requireRole(['BUYER', 'STUDENT', 'ADMIN']);
  const watermark = buildForensicWatermark(profile.full_name, profile.username);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Protected Study Library"
      subtitle="View-only, watermarked study materials assigned to your account. Downloads are disabled."
      navItems={LIBRARY_NAV}
    >
      <ContentGuard watermarkText={watermark}>
        <div className="p-6 sm:p-8">
          <p className="font-mono-num text-xs uppercase tracking-[0.08em] text-[var(--brand-gold)]">
            Protected Viewer Active
          </p>
          <h2 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
            No active materials assigned yet
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
            Once administration activates an E-material entitlement for your account, it will open
            inside this watermarked view-only reader until its configured expiry date.
          </p>
        </div>
      </ContentGuard>
    </PortalShell>
  );
}
