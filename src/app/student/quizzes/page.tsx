import { ContentGuard } from '@/components/content-guard';
import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';
import { buildForensicWatermark } from '@/lib/security/hmac';

export default async function StudentQuizzesPage() {
  const { profile } = await requireRole(['STUDENT']);
  const watermark = buildForensicWatermark(profile.full_name, profile.username);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="Online Quizzes"
      subtitle="Server-timed objective quizzes inside a watermarked view-only screen."
      navItems={STUDENT_NAV}
    >
      <ContentGuard watermarkText={watermark}>
        <div className="p-6 text-sm text-[var(--text-secondary)]">
          Assigned quizzes appear here when published by your teachers. Correct answers stay hidden
          per quiz policy (default: revealed after the deadline).
        </div>
      </ContentGuard>
    </PortalShell>
  );
}
