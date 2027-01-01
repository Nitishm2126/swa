import type { PortalNavItem } from './portal-shell';

export const ADMIN_NAV: PortalNavItem[] = [
  { label: 'Overview', href: '/admin', status: 'live', group: 'Overview' },
  { label: 'Batches & Timings', href: '/admin/batches', status: 'live', group: 'Academics' },
  { label: 'Sessions & Timetable', href: '/admin/sessions', status: 'live', group: 'Academics' },
  { label: 'Academic Structure', href: '/admin/academics', status: 'live', group: 'Academics' },
  { label: 'Progress Review', href: '/admin/progress', status: 'live', group: 'Academics' },
  { label: 'Students & CSV', href: '/admin/students', status: 'live', group: 'People' },
  { label: 'Staff & Assignments', href: '/admin/staff', status: 'live', group: 'People' },
  { label: 'Staff QR Check-In', href: '/admin/staff-qr', status: 'live', group: 'People' },
  {
    label: 'E-Materials & Access',
    href: '/admin/materials',
    status: 'live',
    group: 'Content & Money',
  },
  { label: 'Fees & Receipts', href: '/admin/fees', status: 'live', group: 'Content & Money' },
  {
    label: 'Announcements',
    href: '/admin/announcements',
    status: 'live',
    group: 'Content & Money',
  },
  { label: 'Enquiries', href: '/admin/enquiries', status: 'live', group: 'Content & Money' },
  { label: 'Audit Logs', href: '/admin/audit-logs', status: 'live', group: 'System' },
  { label: 'Academy Settings', href: '/admin/settings', status: 'live', group: 'System' },
];
