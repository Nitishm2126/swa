import type { PortalNavItem } from './portal-shell';

export const ADMIN_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/admin', status: 'live', group: 'Command' },
  { label: 'Batches & Timings', href: '/admin/batches', status: 'live', group: 'Academics' },
  { label: 'Sessions & Timetable', href: '/admin/sessions', status: 'live', group: 'Academics' },
  { label: 'Academic Structure', href: '/admin/academics', status: 'live', group: 'Academics' },
  { label: 'Progress Review', href: '/admin/progress', status: 'live', group: 'Academics' },
  {
    label: 'Students & CSV',
    href: '/admin/students',
    status: 'live',
    group: 'People & Attendance',
  },
  {
    label: 'Staff & Assignments',
    href: '/admin/staff',
    status: 'live',
    group: 'People & Attendance',
  },
  {
    label: 'Staff QR Check-In',
    href: '/admin/staff-qr',
    status: 'live',
    group: 'People & Attendance',
  },
  {
    label: 'E-Materials & Access',
    href: '/admin/materials',
    status: 'live',
    group: 'Finance & Library',
  },
  { label: 'Fees & Receipts', href: '/admin/fees', status: 'live', group: 'Finance & Library' },
  { label: 'Announcements', href: '/admin/announcements', status: 'live', group: 'Communications' },
  { label: 'Enquiries', href: '/admin/enquiries', status: 'live', group: 'Communications' },
  { label: 'Audit Logs', href: '/admin/audit-logs', status: 'live', group: 'Governance' },
  { label: 'Academy Settings', href: '/admin/settings', status: 'live', group: 'Governance' },
];
