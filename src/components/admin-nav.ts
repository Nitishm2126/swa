import type { PortalNavItem } from './portal-shell';

export const ADMIN_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/admin', status: 'live' },
  { label: 'Batches & Timings', href: '/admin/batches', status: 'live' },
  { label: 'Sessions & Timetable', href: '/admin/sessions', status: 'live' },
  { label: 'Academic Structure', href: '/admin/academics', status: 'live' },
  { label: 'Progress Review', href: '/admin/progress', status: 'live' },
  { label: 'Students & CSV', href: '/admin/students', status: 'live' },
  { label: 'Staff & Assignments', href: '/admin/staff', status: 'live' },
  { label: 'Staff QR Check-In', href: '/admin/staff-qr', status: 'live' },
  { label: 'E-Materials & Access', href: '/admin/materials', status: 'live' },
  { label: 'Fees & Receipts', href: '/admin/fees', status: 'live' },
  { label: 'Announcements', href: '/admin/announcements', status: 'live' },
  { label: 'Enquiries', href: '/admin/enquiries', status: 'live' },
  { label: 'Audit Logs', href: '/admin/audit-logs', status: 'live' },
  { label: 'Academy Settings', href: '/admin/settings', status: 'live' },
];
