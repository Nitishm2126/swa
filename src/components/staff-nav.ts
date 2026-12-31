import type { PortalNavItem } from './portal-shell';

export const STAFF_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/staff', status: 'live' },
  { label: 'QR Check-In', href: '/staff/check-in', status: 'live' },
  { label: 'Student Attendance', href: '/staff/attendance', status: 'live' },
  { label: 'Assigned Students', href: '/staff/students', status: 'live' },
  { label: 'Daily Progress', href: '/staff/progress', status: 'live' },
  { label: 'Tuition Marks', href: '/staff/marks', status: 'live' },
  { label: 'Verify School Marks', href: '/staff/verify', status: 'live' },
  { label: 'Quizzes', href: '/staff/quizzes', status: 'live' },
  { label: 'Announcements', href: '/staff/announcements', status: 'live' },
];
