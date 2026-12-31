import type { PortalNavItem } from './portal-shell';

export const STUDENT_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/student', status: 'live', group: 'My Academy' },
  { label: 'Attendance History', href: '/student/attendance', status: 'live', group: 'My Academy' },
  { label: 'Timetable', href: '/student/timetable', status: 'live', group: 'My Academy' },
  { label: 'Tuition Results', href: '/student/results', status: 'live', group: 'Assessments' },
  { label: 'School Marks', href: '/student/school-marks', status: 'live', group: 'Assessments' },
  { label: 'Online Quizzes', href: '/student/quizzes', status: 'live', group: 'Assessments' },
  { label: 'Study Materials', href: '/student/materials', status: 'live', group: 'Library & Fees' },
  { label: 'Fees & Receipts', href: '/student/fees', status: 'live', group: 'Library & Fees' },
  { label: 'Announcements', href: '/student/announcements', status: 'live', group: 'Notices' },
];
