-- =============================================================================
-- Skill Wings Academy — Initial Production Schema (PRD v2.2)
-- =============================================================================
-- Timezone rule: ALL timestamps stored in UTC (`timestamptz`).
-- Display timezone: Asia/Kolkata (IST, UTC+5:30).
-- Currency rule: INR stored as integer paise (`amount_paise`) for payments
-- and exact numeric(12,2) for fee plans/ledgers.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.user_role as enum ('ADMIN', 'STAFF', 'STUDENT', 'BUYER');
create type public.account_status as enum ('ACTIVE', 'INACTIVE', 'ALUMNI');
create type public.session_status as enum ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED');
create type public.attendance_status as enum ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED');
create type public.mark_origin as enum ('TUITION', 'SCHOOL');
create type public.verification_status as enum ('PENDING', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED');
create type public.quiz_status as enum ('DRAFT', 'PUBLISHED', 'ARCHIVED');
create type public.quiz_reveal_policy as enum ('IMMEDIATE', 'AFTER_DEADLINE', 'NEVER');
create type public.entitlement_source as enum ('MANUAL_WHATSAPP', 'RAZORPAY', 'FREE', 'ADMIN_GRANT');
create type public.entitlement_status as enum ('ACTIVE', 'EXPIRED', 'REVOKED');
create type public.fee_plan_type as enum ('MONTHLY', 'TERM', 'COURSE', 'CUSTOM');
create type public.fee_status as enum ('DUE', 'PARTIAL', 'PAID', 'WAIVED', 'OVERDUE');
create type public.payment_method as enum ('CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'RAZORPAY');
create type public.order_status as enum ('CREATED', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED');
create type public.enquiry_status as enum ('NEW', 'CONTACTED', 'ENROLLED', 'CLOSED');

-- -----------------------------------------------------------------------------
-- Updated-at trigger helper
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Identity, Auth Metadata & DPDP Consent
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  username text not null unique check (username ~ '^[a-z0-9._-]{3,32}$'),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  role public.user_role not null,
  status public.account_status not null default 'ACTIVE',
  email text,
  phone text,
  must_change_password boolean not null default true,
  -- Enforces single active session for STUDENT and BUYER accounts
  active_session_id text,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete restrict,
  guardian_name text not null,
  guardian_phone text not null,
  consent_version text not null default '1.0',
  consented_at timestamptz not null default now(),
  recorded_by uuid references public.profiles(id) on delete set null,
  notes text
);

-- -----------------------------------------------------------------------------
-- Academic Structure
-- -----------------------------------------------------------------------------
create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  label text not null unique, -- e.g. '2026-27'
  starts_on date not null,
  ends_on date not null check (ends_on > starts_on),
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, -- 'MATRIC', 'CBSE'
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, -- e.g. '10-CBSE-EVE-26'
  name text not null,
  grade smallint not null check (grade between 7 and 12),
  board_id uuid not null references public.boards(id) on delete restrict,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  capacity integer not null default 35 check (capacity > 0),
  schedule_summary text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_batches_updated_at
  before update on public.batches
  for each row execute function public.set_updated_at();

create table public.batch_subjects (
  batch_id uuid not null references public.batches(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  primary key (batch_id, subject_id)
);

-- -----------------------------------------------------------------------------
-- Students & Staff (effective-dated enrollments preserve history on transfer)
-- -----------------------------------------------------------------------------
create table public.students (
  profile_id uuid primary key references public.profiles(id) on delete restrict,
  admission_no text not null unique, -- e.g. 'SWA-2026-001'
  grade smallint not null check (grade between 7 and 12),
  board_id uuid not null references public.boards(id) on delete restrict,
  -- Intentionally NON-UNIQUE to support siblings sharing a parent phone
  parent_name text not null,
  parent_phone text not null,
  school_name text,
  joined_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_students_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();

create table public.staff (
  profile_id uuid primary key references public.profiles(id) on delete restrict,
  employee_code text unique,
  specialization text,
  joined_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_staff_updated_at
  before update on public.staff
  for each row execute function public.set_updated_at();

create table public.batch_enrollments (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete restrict,
  student_id uuid not null references public.students(profile_id) on delete restrict,
  joined_at date not null default current_date,
  left_at date,
  check (left_at is null or left_at >= joined_at),
  created_at timestamptz not null default now()
);

create unique index uq_active_batch_enrollment
  on public.batch_enrollments (batch_id, student_id)
  where left_at is null;

create table public.staff_assignments (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff(profile_id) on delete restrict,
  batch_id uuid not null references public.batches(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  assigned_from date not null default current_date,
  assigned_until date,
  check (assigned_until is null or assigned_until >= assigned_from),
  created_at timestamptz not null default now()
);

create unique index uq_active_staff_assignment
  on public.staff_assignments (staff_id, batch_id, subject_id)
  where assigned_until is null;

-- -----------------------------------------------------------------------------
-- Sessions, Timetable & Daily Teaching Progress
-- -----------------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  staff_id uuid not null references public.staff(profile_id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  room text,
  status public.session_status not null default 'SCHEDULED',
  status_note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_sessions_updated_at
  before update on public.sessions
  for each row execute function public.set_updated_at();

create table public.progress_updates (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.sessions(id) on delete set null,
  batch_id uuid not null references public.batches(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  staff_id uuid not null references public.staff(profile_id) on delete restrict,
  taught_on date not null default current_date,
  topic_covered text not null,
  lesson_description text,
  syllabus_percent numeric(5,2) check (syllabus_percent is null or syllabus_percent between 0 and 100),
  homework text,
  remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_progress_updates_updated_at
  before update on public.progress_updates
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Attendance: Staff QR Check-In + In-App Student Roster
-- -----------------------------------------------------------------------------
create table public.staff_attendance_qr (
  id uuid primary key default gen_random_uuid(),
  label text not null default 'Main Academy Desk',
  -- Secret used server-side for HMAC-SHA256 rotating tokens (never returned to client)
  hmac_secret text not null,
  is_active boolean not null default true,
  rotation_seconds smallint not null default 15 check (rotation_seconds between 10 and 60),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.staff_attendance_records (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff(profile_id) on delete restrict,
  check_date date not null, -- IST calendar date
  checked_in_at timestamptz not null default now(),
  qr_id uuid references public.staff_attendance_qr(id) on delete set null,
  source text not null default 'QR' check (source in ('QR', 'ADMIN_MANUAL')),
  notes text,
  unique (staff_id, check_date)
);

create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete restrict,
  student_id uuid not null references public.students(profile_id) on delete restrict,
  batch_id uuid not null references public.batches(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  status public.attendance_status not null default 'PRESENT',
  recorded_by uuid not null references public.profiles(id) on delete restrict,
  recorded_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create trigger trg_attendance_records_updated_at
  before update on public.attendance_records
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Examinations, Marks & Verification
-- -----------------------------------------------------------------------------
create table public.examinations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  origin public.mark_origin not null,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  batch_id uuid references public.batches(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  exam_date date not null,
  max_marks numeric(6,2) not null check (max_marks > 0),
  pass_marks numeric(6,2) check (pass_marks is null or (pass_marks >= 0 and pass_marks <= max_marks)),
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_examinations_updated_at
  before update on public.examinations
  for each row execute function public.set_updated_at();

create table public.student_marks (
  id uuid primary key default gen_random_uuid(),
  examination_id uuid not null references public.examinations(id) on delete restrict,
  student_id uuid not null references public.students(profile_id) on delete restrict,
  origin public.mark_origin not null,
  max_marks numeric(6,2) not null check (max_marks > 0),
  obtained_marks numeric(6,2) check (obtained_marks is null or (obtained_marks >= 0 and obtained_marks <= max_marks)),
  is_absent boolean not null default false,
  verification_status public.verification_status not null default 'APPROVED',
  proof_storage_key text,
  entered_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((is_absent = true and obtained_marks is null) or (is_absent = false and obtained_marks is not null)),
  unique (examination_id, student_id)
);

create trigger trg_student_marks_updated_at
  before update on public.student_marks
  for each row execute function public.set_updated_at();

create table public.mark_verifications (
  id uuid primary key default gen_random_uuid(),
  mark_id uuid not null references public.student_marks(id) on delete restrict,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  decision public.verification_status not null,
  comment text,
  reviewed_at timestamptz not null default now()
);

create table public.mark_correction_requests (
  id uuid primary key default gen_random_uuid(),
  mark_id uuid not null references public.student_marks(id) on delete restrict,
  student_id uuid not null references public.students(profile_id) on delete restrict,
  requested_marks numeric(6,2) not null check (requested_marks >= 0),
  reason text not null,
  status public.verification_status not null default 'PENDING',
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_comment text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- -----------------------------------------------------------------------------
-- Online Quizzes (server-timed, protected viewer, default AFTER_DEADLINE)
-- -----------------------------------------------------------------------------
create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  instructions text,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 240),
  opens_at timestamptz not null,
  closes_at timestamptz not null check (closes_at > opens_at),
  max_attempts smallint not null default 1 check (max_attempts > 0 and max_attempts <= 5),
  shuffle_options boolean not null default true,
  negative_marks numeric(4,2) not null default 0 check (negative_marks >= 0),
  reveal_policy public.quiz_reveal_policy not null default 'AFTER_DEADLINE',
  status public.quiz_status not null default 'DRAFT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_quizzes_updated_at
  before update on public.quizzes
  for each row execute function public.set_updated_at();

create table public.quiz_assignments (
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete restrict,
  primary key (quiz_id, batch_id)
);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  prompt text not null,
  marks numeric(5,2) not null default 1 check (marks > 0),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.quiz_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  label text not null,
  is_correct boolean not null default false,
  position integer not null default 0
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete restrict,
  student_id uuid not null references public.students(profile_id) on delete restrict,
  attempt_no smallint not null default 1 check (attempt_no > 0),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  score numeric(7,2),
  max_score numeric(7,2),
  unique (quiz_id, student_id, attempt_no)
);

create table public.quiz_responses (
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete restrict,
  selected_option_id uuid references public.quiz_options(id) on delete restrict,
  saved_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

-- -----------------------------------------------------------------------------
-- E-Materials, Time-Limited Entitlements & Staged Payments
-- -----------------------------------------------------------------------------
create table public.material_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  category_id uuid references public.material_categories(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  board_id uuid references public.boards(id) on delete set null,
  grade smallint check (grade is null or grade between 7 and 12),
  is_free boolean not null default false,
  price_paise integer not null default 0 check (price_paise >= 0),
  default_access_days integer not null default 90 check (default_access_days > 0),
  page_count integer check (page_count is null or page_count > 0),
  -- Private Supabase Storage key (NEVER a public URL; zero direct downloads)
  storage_object_key text,
  preview_note text,
  is_published boolean not null default false,
  is_archived boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((is_free = true and price_paise = 0) or (is_free = false and price_paise > 0))
);

create trigger trg_materials_updated_at
  before update on public.materials
  for each row execute function public.set_updated_at();

create table public.material_packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  price_paise integer not null check (price_paise > 0),
  default_access_days integer not null default 180 check (default_access_days > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.package_materials (
  package_id uuid not null references public.material_packages(id) on delete cascade,
  material_id uuid not null references public.materials(id) on delete restrict,
  primary key (package_id, material_id)
);

create table public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete restrict,
  material_id uuid references public.materials(id) on delete restrict,
  package_id uuid references public.material_packages(id) on delete restrict,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  status public.order_status not null default 'CREATED',
  razorpay_order_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((material_id is not null)::int + (package_id is not null)::int = 1)
);

create trigger trg_payment_orders_updated_at
  before update on public.payment_orders
  for each row execute function public.set_updated_at();

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.payment_orders(id) on delete restrict,
  razorpay_payment_id text not null unique,
  amount_paise integer not null check (amount_paise > 0),
  status text not null,
  raw_method text,
  verified_via text not null check (verified_via in ('CALLBACK', 'WEBHOOK')),
  captured_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.payment_orders(id) on delete restrict,
  gateway_refund_id text unique,
  amount_paise integer not null check (amount_paise > 0),
  reason text not null,
  processed_by uuid not null references public.profiles(id) on delete restrict,
  processed_at timestamptz not null default now()
);

create table public.material_entitlements (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete restrict,
  material_id uuid not null references public.materials(id) on delete restrict,
  source public.entitlement_source not null,
  order_id uuid references public.payment_orders(id) on delete restrict,
  status public.entitlement_status not null default 'ACTIVE',
  granted_at timestamptz not null default now(),
  -- Required time-limited viewing window (PRD v2.2 decision #18)
  expires_at timestamptz not null,
  granted_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz,
  revoke_reason text,
  notes text,
  unique (profile_id, material_id)
);

create table public.material_views (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials(id) on delete restrict,
  profile_id uuid not null references public.profiles(id) on delete restrict,
  page_number integer not null check (page_number > 0),
  viewed_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Tuition Fees & Non-GST Immutable FY Receipts
-- -----------------------------------------------------------------------------
create table public.fee_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(profile_id) on delete restrict,
  academic_year_id uuid not null references public.academic_years(id) on delete restrict,
  plan_type public.fee_plan_type not null,
  label text not null, -- e.g. 'January 2027 Tuition Fee'
  base_amount numeric(12,2) not null check (base_amount >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0 and discount_amount <= base_amount),
  due_date date not null,
  status public.fee_status not null default 'DUE',
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_fee_records_updated_at
  before update on public.fee_records
  for each row execute function public.set_updated_at();

create table public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  fee_record_id uuid not null references public.fee_records(id) on delete restrict,
  student_id uuid not null references public.students(profile_id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  method public.payment_method not null,
  reference_no text,
  paid_on date not null default current_date,
  recorded_by uuid not null references public.profiles(id) on delete restrict,
  notes text,
  created_at timestamptz not null default now()
);

create table public.receipt_sequences (
  fy_label text primary key, -- e.g. '2026-27'
  last_number integer not null default 0
);

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  fee_payment_id uuid not null unique references public.fee_payments(id) on delete restrict,
  student_id uuid not null references public.students(profile_id) on delete restrict,
  receipt_number text not null unique, -- e.g. 'SWA/2026-27/0001'
  fy_label text not null,
  -- Immutable JSON snapshot of issued non-GST receipt fields
  snapshot_json jsonb not null,
  issued_at timestamptz not null default now(),
  voided_at timestamptz,
  void_reason text,
  voided_by uuid references public.profiles(id) on delete set null
);

-- -----------------------------------------------------------------------------
-- Announcements, Enquiries & Append-Only Audit Logs
-- -----------------------------------------------------------------------------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience_role public.user_role, -- NULL = all roles
  batch_id uuid references public.batches(id) on delete set null,
  published_by uuid not null references public.profiles(id) on delete restrict,
  published_at timestamptz not null default now()
);

create table public.announcement_reads (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, profile_id)
);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  grade text,
  board text,
  message text not null,
  status public.enquiry_status not null default 'NEW',
  internal_notes text,
  handled_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Hot Query Indexes
-- -----------------------------------------------------------------------------
create index idx_batch_enrollments_student on public.batch_enrollments(student_id);
create index idx_staff_assignments_staff on public.staff_assignments(staff_id);
create index idx_staff_assignments_batch on public.staff_assignments(batch_id);
create index idx_sessions_batch_starts on public.sessions(batch_id, starts_at);
create index idx_attendance_records_student on public.attendance_records(student_id);
create index idx_attendance_records_batch on public.attendance_records(batch_id);
create index idx_student_marks_student on public.student_marks(student_id);
create index idx_quiz_attempts_student on public.quiz_attempts(student_id);
create index idx_material_entitlements_profile on public.material_entitlements(profile_id, status);
create index idx_material_views_material on public.material_views(material_id, viewed_at desc);
create index idx_fee_records_student on public.fee_records(student_id, status);
create index idx_audit_logs_entity on public.audit_logs(entity_type, entity_id);
create index idx_audit_logs_created on public.audit_logs(created_at desc);
