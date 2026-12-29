import { PortalShell } from '@/components/portal-shell';
import { STUDENT_NAV } from '@/components/student-nav';
import { requireRole } from '@/lib/auth/session';

export default async function StudentSchoolMarksPage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title="School Examination Marks"
      subtitle="Submit school exam marks for faculty verification. Verified marks are locked; fixes require a correction request."
      navItems={STUDENT_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
        Submitted school exam marks and verification statuses (PENDING / APPROVED / REJECTED) will
        appear here.
      </div>
    </PortalShell>
  );
}
