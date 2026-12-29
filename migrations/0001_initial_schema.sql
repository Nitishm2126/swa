-- =============================================================================
-- Skill Wings Academy — Cloudflare D1 (SQLite) Initial Schema (PRD v2.2)
-- =============================================================================
-- Timezone rule: ALL timestamps stored as UTC ISO-8601 TEXT.
-- Display timezone: Asia/Kolkata (IST, UTC+5:30).
-- Currency rule: INR stored as integer paise (`price_paise` / `amount_paise`)
-- for E-material orders and REAL for tuition fee plans/ledgers.
-- Booleans stored as INTEGER (0 = false, 1 = true).
-- =============================================================================

PRAGMA foreign_keys = ON;

-- -----------------------------------------------------------------------------
-- Identity, Auth & Sessions (100% Cloudflare D1 + Web Crypto PBKDF2)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'STAFF', 'STUDENT', 'BUYER')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'ALUMNI')),
  email TEXT,
  phone TEXT,
  must_change_password INTEGER NOT NULL DEFAULT 1,
  -- Enforces single active session for STUDENT and BUYER accounts
  active_session_id TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_auth_sessions_profile ON auth_sessions(profile_id);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS consent_records (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  guardian_name TEXT NOT NULL,
  guardian_phone TEXT NOT NULL,
  consent_version TEXT NOT NULL DEFAULT '1.0',
  consented_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  recorded_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  notes TEXT
);

-- -----------------------------------------------------------------------------
-- Editable Academy Settings (singleton row id = 1)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS academy_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  academy_name TEXT NOT NULL DEFAULT 'Skill Wings Academy',
  founder_signatory TEXT NOT NULL DEFAULT 'Abinaya',
  address_line1 TEXT NOT NULL DEFAULT 'No. 4, Ambattur Main Road',
  address_line2 TEXT NOT NULL DEFAULT 'Ambattur, Chennai – 600053, Tamil Nadu',
  phone TEXT NOT NULL DEFAULT '+91 99764 61455',
  default_staff_cutoff_time TEXT NOT NULL DEFAULT '18:10',
  default_batch_timing TEXT NOT NULL DEFAULT '6:00 PM – 8:00 PM',
  receipt_footer_note TEXT NOT NULL DEFAULT 'Non-GST Tuition Receipt — Fees once paid are non-refundable unless duplicate/technical error.',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- -----------------------------------------------------------------------------
-- Academic Structure
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS academic_years (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL UNIQUE,
  starts_on TEXT NOT NULL,
  ends_on TEXT NOT NULL,
  is_current INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS boards (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS batches (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  grade INTEGER NOT NULL CHECK (grade BETWEEN 7 AND 12),
  board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE RESTRICT,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  capacity INTEGER NOT NULL DEFAULT 35 CHECK (capacity > 0),
  schedule_summary TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS batch_subjects (
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  PRIMARY KEY (batch_id, subject_id)
);

-- -----------------------------------------------------------------------------
-- Students & Staff
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE RESTRICT,
  admission_no TEXT NOT NULL UNIQUE,
  grade INTEGER NOT NULL CHECK (grade BETWEEN 7 AND 12),
  board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE RESTRICT,
  -- Intentionally NON-UNIQUE to support siblings sharing a parent phone
  parent_name TEXT NOT NULL,
  parent_phone TEXT NOT NULL,
  school_name TEXT,
  joined_on TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS staff (
  profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE RESTRICT,
  employee_code TEXT UNIQUE,
  specialization TEXT,
  joined_on TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS batch_enrollments (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(profile_id) ON DELETE RESTRICT,
  joined_at TEXT NOT NULL,
  left_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_batch_enrollment
  ON batch_enrollments (batch_id, student_id)
  WHERE left_at IS NULL;

CREATE TABLE IF NOT EXISTS staff_assignments (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL REFERENCES staff(profile_id) ON DELETE RESTRICT,
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  assigned_from TEXT NOT NULL,
  assigned_until TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_staff_assignment
  ON staff_assignments (staff_id, batch_id, subject_id)
  WHERE assigned_until IS NULL;

-- -----------------------------------------------------------------------------
-- Sessions, Timetable & Daily Teaching Progress
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  staff_id TEXT NOT NULL REFERENCES staff(profile_id) ON DELETE RESTRICT,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  room TEXT,
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED')),
  status_note TEXT,
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS progress_updates (
  id TEXT PRIMARY KEY,
  session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL,
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  staff_id TEXT NOT NULL REFERENCES staff(profile_id) ON DELETE RESTRICT,
  taught_on TEXT NOT NULL,
  topic_covered TEXT NOT NULL,
  lesson_description TEXT,
  syllabus_percent REAL CHECK (syllabus_percent IS NULL OR (syllabus_percent >= 0 AND syllabus_percent <= 100)),
  homework TEXT,
  remarks TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- -----------------------------------------------------------------------------
-- Attendance: Staff QR Check-In + In-App Student Roster
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS staff_attendance_qr (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL DEFAULT 'Main Academy Desk',
  hmac_secret TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  rotation_seconds INTEGER NOT NULL DEFAULT 15 CHECK (rotation_seconds BETWEEN 10 AND 60),
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS staff_attendance_records (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL REFERENCES staff(profile_id) ON DELETE RESTRICT,
  check_date TEXT NOT NULL,
  checked_in_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  qr_id TEXT REFERENCES staff_attendance_qr(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'QR' CHECK (source IN ('QR', 'ADMIN_MANUAL')),
  is_late INTEGER NOT NULL DEFAULT 0,
  minutes_late INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  UNIQUE (staff_id, check_date)
);

CREATE TABLE IF NOT EXISTS attendance_records (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(profile_id) ON DELETE RESTRICT,
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'PRESENT' CHECK (status IN ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED')),
  recorded_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (session_id, student_id)
);

-- -----------------------------------------------------------------------------
-- Examinations, Marks & Verification
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS examinations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('TUITION', 'SCHOOL')),
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  batch_id TEXT REFERENCES batches(id) ON DELETE RESTRICT,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  exam_date TEXT NOT NULL,
  max_marks REAL NOT NULL CHECK (max_marks > 0),
  pass_marks REAL,
  is_published INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS student_marks (
  id TEXT PRIMARY KEY,
  examination_id TEXT NOT NULL REFERENCES examinations(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(profile_id) ON DELETE RESTRICT,
  origin TEXT NOT NULL CHECK (origin IN ('TUITION', 'SCHOOL')),
  max_marks REAL NOT NULL CHECK (max_marks > 0),
  obtained_marks REAL,
  is_absent INTEGER NOT NULL DEFAULT 0,
  verification_status TEXT NOT NULL DEFAULT 'APPROVED' CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED')),
  proof_storage_key TEXT,
  entered_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK ((is_absent = 1 AND obtained_marks IS NULL) OR (is_absent = 0 AND obtained_marks IS NOT NULL)),
  UNIQUE (examination_id, student_id)
);

CREATE TABLE IF NOT EXISTS mark_verifications (
  id TEXT PRIMARY KEY,
  mark_id TEXT NOT NULL REFERENCES student_marks(id) ON DELETE RESTRICT,
  reviewer_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  decision TEXT NOT NULL CHECK (decision IN ('PENDING', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED')),
  comment TEXT,
  reviewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS mark_correction_requests (
  id TEXT PRIMARY KEY,
  mark_id TEXT NOT NULL REFERENCES student_marks(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(profile_id) ON DELETE RESTRICT,
  requested_marks REAL NOT NULL CHECK (requested_marks >= 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED')),
  resolved_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  resolved_comment TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  resolved_at TEXT
);

-- -----------------------------------------------------------------------------
-- Online Quizzes
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quizzes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  instructions TEXT,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  created_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 240),
  opens_at TEXT NOT NULL,
  closes_at TEXT NOT NULL,
  max_attempts INTEGER NOT NULL DEFAULT 1 CHECK (max_attempts > 0 AND max_attempts <= 5),
  shuffle_options INTEGER NOT NULL DEFAULT 1,
  negative_marks REAL NOT NULL DEFAULT 0 CHECK (negative_marks >= 0),
  reveal_policy TEXT NOT NULL DEFAULT 'AFTER_DEADLINE' CHECK (reveal_policy IN ('IMMEDIATE', 'AFTER_DEADLINE', 'NEVER')),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS quiz_assignments (
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  PRIMARY KEY (quiz_id, batch_id)
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  marks REAL NOT NULL DEFAULT 1 CHECK (marks > 0),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS quiz_options (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(profile_id) ON DELETE RESTRICT,
  attempt_no INTEGER NOT NULL DEFAULT 1 CHECK (attempt_no > 0),
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL,
  submitted_at TEXT,
  score REAL,
  max_score REAL,
  UNIQUE (quiz_id, student_id, attempt_no)
);

CREATE TABLE IF NOT EXISTS quiz_responses (
  attempt_id TEXT NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES quiz_questions(id) ON DELETE RESTRICT,
  selected_option_id TEXT REFERENCES quiz_options(id) ON DELETE RESTRICT,
  saved_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (attempt_id, question_id)
);

-- -----------------------------------------------------------------------------
-- E-Materials, Time-Limited Entitlements & Staged Payments
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS material_categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  category_id TEXT REFERENCES material_categories(id) ON DELETE SET NULL,
  subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
  board_id TEXT REFERENCES boards(id) ON DELETE SET NULL,
  grade INTEGER CHECK (grade IS NULL OR (grade BETWEEN 7 AND 12)),
  is_free INTEGER NOT NULL DEFAULT 0,
  price_paise INTEGER NOT NULL DEFAULT 0 CHECK (price_paise >= 0),
  default_access_days INTEGER NOT NULL DEFAULT 90 CHECK (default_access_days > 0),
  page_count INTEGER,
  storage_object_key TEXT,
  preview_note TEXT,
  is_published INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK ((is_free = 1 AND price_paise = 0) OR (is_free = 0 AND price_paise > 0))
);

CREATE TABLE IF NOT EXISTS material_packages (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  price_paise INTEGER NOT NULL CHECK (price_paise > 0),
  default_access_days INTEGER NOT NULL DEFAULT 180 CHECK (default_access_days > 0),
  is_published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS package_materials (
  package_id TEXT NOT NULL REFERENCES material_packages(id) ON DELETE CASCADE,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
  PRIMARY KEY (package_id, material_id)
);

CREATE TABLE IF NOT EXISTS payment_orders (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  material_id TEXT REFERENCES materials(id) ON DELETE RESTRICT,
  package_id TEXT REFERENCES material_packages(id) ON DELETE RESTRICT,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'CREATED' CHECK (status IN ('CREATED', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED')),
  razorpay_order_id TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS payment_transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES payment_orders(id) ON DELETE RESTRICT,
  razorpay_payment_id TEXT NOT NULL UNIQUE,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  status TEXT NOT NULL,
  raw_method TEXT,
  verified_via TEXT NOT NULL CHECK (verified_via IN ('CALLBACK', 'WEBHOOK')),
  captured_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS refunds (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES payment_orders(id) ON DELETE RESTRICT,
  gateway_refund_id TEXT UNIQUE,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  reason TEXT NOT NULL,
  processed_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  processed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS material_entitlements (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
  source TEXT NOT NULL CHECK (source IN ('MANUAL_WHATSAPP', 'RAZORPAY', 'FREE', 'ADMIN_GRANT')),
  order_id TEXT REFERENCES payment_orders(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'EXPIRED', 'REVOKED')),
  granted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL,
  granted_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  revoked_at TEXT,
  revoke_reason TEXT,
  notes TEXT,
  UNIQUE (profile_id, material_id)
);

CREATE TABLE IF NOT EXISTS material_views (
  id TEXT PRIMARY KEY,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  page_number INTEGER NOT NULL CHECK (page_number > 0),
  viewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- -----------------------------------------------------------------------------
-- Tuition Fees & Non-GST Immutable FY Receipts
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fee_records (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(profile_id) ON DELETE RESTRICT,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('MONTHLY', 'TERM', 'COURSE', 'CUSTOM')),
  label TEXT NOT NULL,
  base_amount REAL NOT NULL CHECK (base_amount >= 0),
  discount_amount REAL NOT NULL DEFAULT 0 CHECK (discount_amount >= 0 AND discount_amount <= base_amount),
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DUE' CHECK (status IN ('DUE', 'PARTIAL', 'PAID', 'WAIVED', 'OVERDUE')),
  notes TEXT,
  created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS fee_payments (
  id TEXT PRIMARY KEY,
  fee_record_id TEXT NOT NULL REFERENCES fee_records(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(profile_id) ON DELETE RESTRICT,
  amount REAL NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL CHECK (method IN ('CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'RAZORPAY')),
  reference_no TEXT,
  paid_on TEXT NOT NULL,
  recorded_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS receipt_sequences (
  fy_label TEXT PRIMARY KEY,
  last_number INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS receipts (
  id TEXT PRIMARY KEY,
  fee_payment_id TEXT NOT NULL UNIQUE REFERENCES fee_payments(id) ON DELETE RESTRICT,
  student_id TEXT NOT NULL REFERENCES students(profile_id) ON DELETE RESTRICT,
  receipt_number TEXT NOT NULL UNIQUE,
  fy_label TEXT NOT NULL,
  snapshot_json TEXT NOT NULL,
  issued_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  voided_at TEXT,
  void_reason TEXT,
  voided_by TEXT REFERENCES profiles(id) ON DELETE SET NULL
);

-- -----------------------------------------------------------------------------
-- Announcements, Enquiries & Append-Only Audit Logs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience_role TEXT,
  batch_id TEXT REFERENCES batches(id) ON DELETE SET NULL,
  published_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  published_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS announcement_reads (
  announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  read_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (announcement_id, profile_id)
);

CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  grade TEXT,
  board TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'CONTACTED', 'ENROLLED', 'CLOSED')),
  internal_notes TEXT,
  handled_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  old_values TEXT,
  new_values TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_batch_enrollments_student ON batch_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_staff_assignments_staff ON staff_assignments(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_assignments_batch ON staff_assignments(batch_id);
CREATE INDEX IF NOT EXISTS idx_sessions_batch_starts ON sessions(batch_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_attendance_records_student ON attendance_records(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_batch ON attendance_records(batch_id);
CREATE INDEX IF NOT EXISTS idx_student_marks_student ON student_marks(student_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student ON quiz_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_material_entitlements_profile ON material_entitlements(profile_id, status);
CREATE INDEX IF NOT EXISTS idx_material_views_material ON material_views(material_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_fee_records_student ON fee_records(student_id, status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
