export type UserRole = 'ADMIN' | 'STAFF' | 'STUDENT' | 'BUYER';
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'ALUMNI';
export type EntitlementSource = 'MANUAL_WHATSAPP' | 'RAZORPAY' | 'FREE' | 'ADMIN_GRANT';
export type EntitlementStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED';
export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'ENROLLED' | 'CLOSED';

export interface ProfileRow {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  status: AccountStatus;
  email: string | null;
  phone: string | null;
  must_change_password: boolean;
  active_session_id: string | null;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MaterialCatalogItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  grade: number | null;
  board: 'MATRIC' | 'CBSE' | 'ALL';
  subject: string;
  category: string;
  isFree: boolean;
  pricePaise: number;
  defaultAccessDays: number;
  pageCount: number | null;
}
