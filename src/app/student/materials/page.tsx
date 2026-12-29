import { ContentGuard } from '@/components/content-guard';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { buildForensicWatermark } from '@/lib/security/hmac';

export default async function StudentMaterialsPage() {
  const { profile } = await requireRole(['STUDENT']);
  const watermark = buildForensicWatermark(profile.full_name, profile.username);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="My Study Materials"
      subtitle="Time-limited, view-only access to assigned notes, question banks, and model papers (no downloads)."
      navItems={STUDENT_NAV}
    >
      <ContentGuard watermarkText={watermark}>
        <div className="p-6 text-sm text-[var(--text-secondary)]">
          Active entitled E-materials appear here inside this watermarked view-only reader until
          their configured expiry date.
        </div>
      </ContentGuard>
    </PortalShell>
  );
}
