import type { PortalNavItem } from './portal-shell';

export const STAFF_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/staff', status: 'live', group: 'Workspace' },
  { label: 'QR Check-In', href: '/staff/check-in', status: 'live', group: 'Daily Ops' },
  { label: 'Student Attendance', href: '/staff/attendance', status: 'live', group: 'Daily Ops' },
  { label: 'Assigned Students', href: '/staff/students', status: 'live', group: 'Daily Ops' },
  { label: 'Daily Progress', href: '/staff/progress', status: 'live', group: 'Teaching & Marks' },
  { label: 'Tuition Marks', href: '/staff/marks', status: 'live', group: 'Teaching & Marks' },
  {
    label: 'Verify School Marks',
    href: '/staff/verify',
    status: 'live',
    group: 'Teaching & Marks',
  },
  { label: 'Quizzes', href: '/staff/quizzes', status: 'live', group: 'Teaching & Marks' },
  { label: 'Announcements', href: '/staff/announcements', status: 'live', group: 'Notices' },
];
