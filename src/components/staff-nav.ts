import type { PortalNavItem } from './portal-shell';

export const STAFF_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/staff', status: 'live' },
  { label: 'QR Check-In', href: '/staff/check-in', status: 'live' },
  { label: 'Student Attendance', href: '/staff/attendance', status: 'live' },
  { label: 'Daily Progress', href: '/staff/progress', status: 'next' },
  { label: 'Tuition Marks', href: '/staff/marks', status: 'next' },
  { label: 'Verify School Marks', href: '/staff/verify', status: 'next' },
  { label: 'Quizzes', href: '/staff/quizzes', status: 'next' },
];
