import { requireRole } from '@/lib/auth/session';
import { PortalShell, type PortalNavItem } from '@/components/portal-shell';

const STUDENT_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/student', status: 'live' },
  { label: 'Attendance History', href: '/student/attendance', status: 'next' },
  { label: 'Timetable', href: '/student/timetable', status: 'next' },
  { label: 'Tuition Results', href: '/student/results', status: 'next' },
  { label: 'School Marks', href: '/student/school-marks', status: 'next' },
  { label: 'Online Quizzes', href: '/student/quizzes', status: 'next' },
  { label: 'Study Materials', href: '/student/materials', status: 'next' },
  { label: 'Fees & Receipts', href: '/student/fees', status: 'next' },
];

export default async function StudentDashboardPage() {
  const { profile } = await requireRole(['STUDENT']);

  return (
    <PortalShell
      role={profile.role}
      fullName={profile.full_name}
      username={profile.username}
      title={`Welcome, ${profile.full_name}`}
      subtitle="Personal academic dashboard — attendance, marks, quizzes, time-limited study materials, and fee receipts."
      navItems={STUDENT_NAV}
    >
      <div className="rounded-lg border border-[var(--border-rule)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          Single-device session active
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          For account safety, signing in on another device automatically signs out this session.
          Attendance, results, quizzes, and protected study notes will appear here as upcoming
          phases roll out.
        </p>
      </div>
    </PortalShell>
  );
}
