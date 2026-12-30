import type { PortalNavItem } from './portal-shell';

export const STUDENT_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/student', status: 'live' },
  { label: 'Attendance History', href: '/student/attendance', status: 'live' },
  { label: 'Timetable', href: '/student/timetable', status: 'live' },
  { label: 'Tuition Results', href: '/student/results', status: 'live' },
  { label: 'School Marks', href: '/student/school-marks', status: 'live' },
  { label: 'Online Quizzes', href: '/student/quizzes', status: 'live' },
  { label: 'Study Materials', href: '/student/materials', status: 'live' },
  { label: 'Fees & Receipts', href: '/student/fees', status: 'live' },
  { label: 'Announcements', href: '/student/announcements', status: 'live' },
];
