# Product Requirements Document (PRD)

# Skill Wings Academy — Digital Academy Management & Learning Platform

| Field | Details |
|---|---|
| **Document Version** | 2.2 (Architecture-ready — zero open ambiguities) |
| **Product Type** | Full-Stack Web Application (AMS + LMS + E-Material Store) |
| **Client** | Skill Wings Academy, Ambattur, Chennai |
| **Target Capacity (Phase 1–6)** | < 100 active students (architected cleanly for up to ~1,000 without rewrite) |
| **Team Size** | 3–4 Developers |
| **Development Budget** | ₹0 development fee (open-source & Cloudflare/Supabase free tiers; see Section 10.2) |
| **Timezone & Locale** | `Asia/Kolkata` (IST, UTC+5:30) display; UTC (`timestamptz`) storage; INR (`₹`) currency |
| **Status** | Approved Baseline — Ready for Phase 1 Architecture & Scaffold |
| **Source Draft** | `PRD.txt` v1.0 (see [docs/PRD-ANALYSIS.md](docs/PRD-ANALYSIS.md) for gap audit) |

> **Core Product Principle:** *One academy. One source of truth. Three role-based portals (Admin, Staff, Student) + a public website.*

---

## 1. Executive Summary & Academy Context

Skill Wings Academy currently runs day-to-day operations across disconnected tools (spreadsheets, WhatsApp, manual registers, paper receipts) alongside a static showcase website. This platform replaces manual record-keeping with a centralized, mobile-first web application covering public discovery, student/staff/batch management, dynamic QR attendance, school and tuition mark tracking, online objective quizzes, digital study-material sales, manual fee tracking, PDF receipts, and analytics.

### 1.1 Verified Academy Profile *(carried over from legacy site — confirm with client)*

| Attribute | Current Known Value | Needs Confirmation? |
|---|---|---|
| Academy Name | Skill Wings Academy | No |
| Founder | Abinaya | Yes (role & sign-off authority) |
| Location | Venkatapuram, Prithvi Pakkam, Ambattur, Chennai, Tamil Nadu 600053 | Yes |
| Public Contact / WhatsApp | `+91 99764 61455` | Yes |
| Current Offerings | **7th & 8th:** Mathematics only · **9th & 10th:** Matric & CBSE · **11th & 12th:** Matric | Yes (subject list per class/board) |
| Existing Brand Assets | Logo & course card imagery (archived in local backup) | Yes (re-import high-res assets in Phase 1) |

### 1.2 Primary Objectives

1. **Eliminate manual registers & spreadsheets** for attendance, tuition marks, fees, and receipts.
2. **Make classroom attendance fast & proxy-resistant** using rotating dynamic QR codes with a manual staff fallback.
3. **Give students transparent progress visibility** (attendance, verified school marks, tuition tests, quizzes, trends).
4. **Monetize study materials safely** through protected storage, server-verified Razorpay checkout, and time-limited access.
5. **Operate reliably on mobile devices** for students and teachers while minimizing ongoing infrastructure cost.

---

## 2. Users, Personas & Portals

| Persona | Interface | Primary Jobs-to-be-Done | Key Constraint |
|---|---|---|---|
| **Public Visitor** | Public Website | Discover courses/boards, submit enquiry, browse study materials, read legal policies | No access to internal portals |
| **Administrator** (1–2 users) | Admin Portal (`/admin`) | Full control of users, batches, schedules, fees, receipts, materials, announcements, audit logs, reports | Break-glass recovery documented |
| **Staff / Teacher** (2–10 users) | Staff Portal (`/staff`) | Run QR attendance, log daily lesson progress, enter tuition marks, review school marks (if enabled), manage assigned quizzes | Strictly scoped to assigned batches & subjects |
| **Student** (< 100 initial; minors ages ~12–18) | Student Portal (`/student`) | View timetable, attendance history, results & analytics; submit school marks; attempt protected quizzes; view time-limited E-materials (no download) & download fee receipts | Strictly scoped to own records; single active session; parental consent tracked |
| **External Buyer** *(Staged: v1 manual → Phase 5b auto)* | Public Store (`/materials`) + Viewer | Browse E-materials, inquire via WhatsApp (v1) or pay via Razorpay (Phase 5b), and view purchased material online (no download) | Marketplace-only `BUYER` role — never accesses LMS, batches, or attendance |

### 2.1 High-Level System Architecture

```mermaid
flowchart LR
    subgraph Clients["Browser / Mobile Clients"]
        PUB["Public Site"]
        ADM["Admin Portal"]
        STF["Staff Portal"]
        STU["Student Portal"]
    end

    subgraph App["Next.js App Router (TypeScript)"]
        UI["React + Tailwind UI"]
        API["Route Handlers & Server Actions"]
        AUTHZ["RBAC + Zod Validation"]
    end

    subgraph Data["Supabase Platform"]
        AUTH["Supabase Auth (JWT + Sessions)"]
        DB[("PostgreSQL + RLS")]
        STORE["Private Storage Buckets"]
    end

    subgraph External["External Services"]
        RZP["Razorpay Orders & Webhooks"]
        SMTP["Email Provider (Resend / Brevo)"]
    end

    Clients --> UI --> API
    API --> AUTHZ
    AUTHZ --> AUTH
    AUTHZ --> DB
    AUTHZ --> STORE
    API <--> RZP
    API --> SMTP
```

---

## 3. Product Scope & Functional Requirements

All interfaces share one Next.js backend, one PostgreSQL database, and one design system.

### Module 1 — Public Website (`/`)

| ID | Feature | Requirements | Priority |
|---|---|---|---|
| **PUB-01** | **Homepage** | Navbar, hero, academy overview, courses/boards summary, faculty, achievements, featured resources, contact CTA, footer. Responsive & SEO-optimized (OpenGraph, JSON-LD `EducationalOrganization`). | P0 |
| **PUB-02** | **About & Courses** | Academy background, vision/mission, methodology, achievements. Course catalog filterable by standard (7th–12th), board (Matric/CBSE), and subject. | P0 |
| **PUB-03** | **Contact & Enquiry** | Enquiry form (name, phone, student grade, board, message) with honeypot/rate limiting. Saves to `enquiries` table; Admin tracks status (`NEW` → `CONTACTED` → `ENROLLED` → `CLOSED`). Direct WhatsApp/phone link retained. | P0 |
| **PUB-04** | **E-Material Catalogue** | Public browse of free and paid materials & bundles (metadata, sample preview if provided, price). **v1 launch:** *"Buy on WhatsApp"* button with pre-filled message (name, material title, price). **Phase 5b upgrade:** direct Razorpay online checkout for automated account/access unlock. | P1 |
| **PUB-05** | **Legal & Policy Pages** | **Mandatory for Razorpay KYC & DPDP Act:** Terms & Conditions, Privacy Policy (explicitly covering minor data), Refund & Cancellation Policy (*non-refundable once access is granted; refunds only for duplicate payment or technical error*), Digital Delivery Policy (in-browser protected view only), Contact Us. | P0 |
| **PUB-06** | **Authentication Entry** | Unified or role-labeled login routes (`/login` with post-auth redirect to `/admin`, `/staff`, `/student`, or `/library` for `BUYER`), forgot-password flow, and **forced password change on first login** when provisioned with a temporary password. **No public self-signup for Admin/Staff/Student.** | P0 |

---

### Module 2 — Authentication, Accounts & Authorization

| ID | Feature | Requirements | Priority |
|---|---|---|---|
| **AUTH-01** | **Provisioning** | Initial Admin provisioned via secure CLI seed script (never open signup). Only Admin creates Staff and Student accounts. | P0 |
| **AUTH-02** | **Student Onboarding (Custom Username)** | Fields: full name, unique admission number (`SWA-YYYY-NNN`), unique custom **`username`**, grade, board, email *(optional)*, student phone *(optional)*, **parent/guardian name & phone** *(non-unique — supports siblings)*, parental consent flag + timestamp, assigned batch(es), subjects, status (`ACTIVE`, `INACTIVE`, `ALUMNI`). Admin sets a **one-time temporary password (forced change on first login)**. Internally maps `username` to a synthetic Supabase Auth email when no email is provided. | P0 |
| **AUTH-03** | **Staff Onboarding** | Fields: full name, unique **`username`**, email *(optional)*, phone, assigned subjects/batches, status (`ACTIVE`, `INACTIVE`). Deactivation immediately revokes active sessions and blocks API/RLS access. | P0 |
| **AUTH-04** | **Session, Single-Device & Recovery** | HTTP-only secure cookies via Supabase Auth SSR; **single active session enforced for `STUDENT` and `BUYER` accounts** (`active_session_id` rotated on each login — old device is logged out immediately to deter credential sharing). Forgotten passwords: **Admin issues a new one-time temporary password (forced change on next login)**; optional email reset if user has a real email. | P0 |
| **AUTH-05** | **Admin Break-Glass** | Require at least 2 recovery paths (verified admin email + documented offline owner recovery procedure via Supabase dashboard) so a single lockout never bricks the academy. | P1 |
| **AUTH-06** | **Consent & Account Lifecycle** | Record parental consent version & date for minors. Support soft-deactivation (preserves historical marks/receipts for audit) rather than cascading hard delete. | P0 |

---

### Module 3 — Admin Portal (`/admin`)

| ID | Feature | Requirements | Priority |
|---|---|---|---|
| **ADM-01** | **Executive Overview** | Live DB-computed cards: active students, active staff, batches, today's sessions, attendance % (today & 30-day), pending fees, monthly collections, recent quiz submissions, pending school-mark verifications, new enquiries. | P0 |
| **ADM-02** | **Student Management** | CRUD, bulk CSV import (with dry-run validation preview for onboarding existing students), search/filter by batch/board/grade/status. Consolidated 360° profile tab: Details, Enrollments, Attendance, Tuition Marks, School Marks, Quizzes, Fees/Receipts, Purchases. **Batch transfers preserve historical enrollments (`joined_at`/`left_at`).** | P0 |
| **ADM-03** | **Staff Management** | CRUD, assign/unassign batches & subjects (effective-dated), view session history & daily progress submissions, deactivate accounts. | P0 |
| **ADM-04** | **Academic Structure** | Manage `academic_years`, `boards` (Matric/CBSE), `subjects`, and `batches` (unique code, grade, board, academic year, capacity, schedule metadata, archive flag). Never hard-delete a batch with attendance/marks. | P0 |
| **ADM-05** | **Sessions & Timetable** | Create single or recurring weekly sessions (batch, subject, staff, date, start/end time in IST, room). Support `SCHEDULED`, `COMPLETED`, `CANCELLED`, `RESCHEDULED` statuses with reason note. Detect staff/room time overlaps. | P0 |
| **ADM-06** | **Daily Progress Review** | View/filter staff daily teaching logs and syllabus completion % by batch/subject/date range. | P1 |
| **ADM-07** | **E-Material Management** | Upload PDFs/resources to private storage (max file size enforced), optional preview sample, organize by category/grade/board/subject/batch, set free/paid pricing, build bundles/packages, **configure viewing expiry duration (e.g., 30/90/180 days or fixed exam date)**, grant/extend/revoke manual entitlements (`MANUAL_WHATSAPP`), publish/unpublish, archive, view sales & `material_views` logs. | P1 |
| **ADM-08** | **Fee Management (Manual v1)** | Create **mixed student fee plans** (monthly, term-wise, and one-time course-based) with optional discounts. Record **full or partial** manual payments (Cash, UPI, Bank Transfer, Cheque, reference #), compute outstanding balance automatically, track overdue status (`DUE`, `PARTIAL`, `PAID`, `WAIVED`, `OVERDUE`). | P1 |
| **ADM-09** | **PDF Receipt Generation (Non-GST)** | Server-side **non-GST** PDF receipts (small tuition academy, no GST registration) with **unique, gap-free sequential number per financial year** (e.g., `SWA/2026-27/0001`). Stores **immutable JSON snapshot** of issued fields so later student edits never alter past receipts. Corrections issue a **void/reversal note** — receipts are never edited or deleted. | P1 |
| **ADM-10** | **Analytics & Exports** | Student, batch, and financial reports with date-range + batch + subject filters. CSV export for tables and PDF summary export. | P2 |
| **ADM-11** | **Announcements & Audit Logs** | Publish targeted announcements (All, Role, Batch, Individual). Read-only viewer for `audit_logs` (who changed what, old/new JSON diff, timestamp, IP/context). | P1 |

---

### Module 4 — Staff Portal (`/staff`)

| ID | Feature | Requirements | Priority |
|---|---|---|---|
| **STF-01** | **Overview** | Today's sessions, assigned batches/subjects, quick "Start QR Attendance" CTA, pending mark verifications, recent test averages. | P0 |
| **STF-02** | **Staff Self-Attendance (QR Check-In)** | **Admin Portal displays a rotating dynamic QR** (HMAC-signed, rotates every 10–15s, TTL 25–30s) at the academy. **Staff scan it from the Staff Portal** to record their own attendance (`staff_attendance_records`, unique per `(staff_id, date)` or session). *(Students do NOT scan QR.)* | P0 |
| **STF-03** | **Student Attendance (In-App Roster, Audited)** | Staff open an assigned batch session in the Staff Portal and **mark student attendance directly in the app** (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`) using a fast one-tap mobile roster. Staff can **edit freely** for their assigned batches; **every change is recorded in `audit_logs`** with actor, timestamp, and old/new values. | P0 |
| **STF-04** | **Daily Progress Logs** | Record date, session/batch, subject, topic covered, syllabus % delta, homework, remarks. Editable by author within 24h; auditable thereafter. | P1 |
| **STF-05** | **Tuition Test Marks** | Create test (title, batch, subject, date, max marks, pass marks), enter/update marks in a fast keyboard-friendly grid, handle `ABSENT` distinct from `0`. Staff can **edit freely for assigned batches** with every update timestamped & logged in `audit_logs`. Option to keep `DRAFT` before publishing to students. | P0 |
| **STF-06** | **School Marks Verification** | Review student-submitted school exam marks queue (`PENDING` → `APPROVED` / `REJECTED` with comment). | P1 |
| **STF-07** | **Quiz Management** | Create MCQ quizzes for assigned batches/subjects: instructions, time limit (minutes), availability window (`opens_at`, `closes_at`), marks per question (optional negative marking), option shuffle, max attempts (default 1), answer-reveal policy (teacher-configurable, **default: `AFTER_DEADLINE`**; options: `IMMEDIATE`, `AFTER_DEADLINE`, `NEVER`), `DRAFT`/`PUBLISHED`/`ARCHIVED` status. View submission matrix & item-level accuracy. **Protected viewer applies to quiz screens (Section 3, PAY-05).** | P1 |
| **STF-08** | **Scoped Student Records** | Read-only view of students enrolled in staff's assigned batches only, **including student and parent phone numbers** for parent/student follow-up. Strictly zero access to unassigned batches. | P0 |

---

### Module 5 — Student Portal (`/student`)

| ID | Feature | Requirements | Priority |
|---|---|---|---|
| **STU-01** | **Overview** | Greeting, batch/board badge, today's & next class, attendance %, latest tuition test & quiz scores, active quizzes, unread announcements, and quick access to owned study materials. | P0 |
| **STU-02** | **Attendance History (Read-Only)** | Clean calendar & subject-wise attendance percentage marked by staff in class (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`). *(No QR scanner or camera permission required for students.)* | P0 |
| **STU-03** | **School Examination Marks** | Enter exam name (Quarterly, Half-Yearly, Annual, Unit Test, etc.), academic year, subject, max marks, obtained marks, exam date, optional report-card photo/PDF upload. Validation: `0 ≤ obtained ≤ max`. Status badge (`PENDING`, `APPROVED`, `REJECTED`). **Verified marks are locked**; changes require submitting a `correction_request`. | P1 |
| **STU-04** | **Tuition Results & Analytics** | Own tuition marks history, subject-wise averages, school vs. tuition comparison (verified data clearly distinguished from pending), exam-over-exam trend, strongest/weakest subjects, attendance-vs-score correlation. Batch comparisons (if enabled) expose **anonymized batch average/rank only — never other students' names or scores**. | P1 |
| **STU-05** | **Timetable & Announcements** | Weekly/list schedule showing cancelled or rescheduled sessions clearly. Announcements feed with unread indicator. | P0 |
| **STU-06** | **Online Quizzes** | View assigned/upcoming/completed quizzes. Start creates server-side `quiz_attempt` with `expires_at = min(now + duration, closes_at)`. Answers auto-save periodically (survives refresh/drop). **Server enforces deadline and prevents duplicate final submissions.** Auto-evaluates objective answers immediately; reveals correct answers strictly per quiz policy. | P1 |
| **STU-07** | **Learning Materials & Receipts** | Browse/filter materials, purchase (WhatsApp-assisted v1 / Razorpay Phase 5b), and **view owned materials in protected view-only reader (no download, watermarked)** via server-controlled short-lived page streams. View fee ledger & download own **non-GST** PDF receipts. | P1 |

---

### Module 6 — E-Material Marketplace, Staged Payments & Content Protection

| ID | Feature | Requirements | Priority |
|---|---|---|---|
| **PAY-01** | **Catalog & Bundles** | Free items, single paid items, and package bundles (purchasing a bundle grants entitlement to all included items; prevent double-charging if user already owns an item). | P1 |
| **PAY-02a** | **v1 Launch Flow (WhatsApp-Assisted)** | Public catalogue shows **"Buy on WhatsApp"** CTA with pre-filled message (`material title`, `price`). Buyer sends name/details and payment screenshot to academy WhatsApp. Owner/Admin verifies manually, **creates a `BUYER` (or assigns `STUDENT`) account with a temporary password (forced reset on first login)**, and grants `material_entitlements` (`source = 'MANUAL_WHATSAPP'`). | P0 |
| **PAY-02b** | **Phase 5b Upgrade (Razorpay Auto)** | Backend computes authoritative price in paise (never trust client amount), creates `payment_orders` row + Razorpay Order (`order_id`), opens Razorpay Checkout, and auto-unlocks access (`source = 'RAZORPAY'`). Supports both `STUDENT` and `BUYER` accounts. | P1 |
| **PAY-03** | **Dual Verification + Idempotency** | *(Phase 5b)* Grant entitlement via **either** verified callback signature (`HMAC-SHA256(order_id + "\|" + payment_id, secret)`) **or** verified Razorpay webhook (`X-Razorpay-Signature`, raw body). Both paths run inside one idempotent DB transaction keyed on unique `razorpay_order_id` / `razorpay_payment_id` so duplicate callbacks/webhooks **never** create duplicate entitlements or transactions. | P1 |
| **PAY-04** | **Failure & Refund Handling** | Failed/abandoned orders stay `FAILED`/`EXPIRED` with no entitlement. Refund policy: **non-refundable once account/material access is granted** (refunds only for duplicate payment or technical error). Admin-recorded refunds transition entitlement to `REVOKED` and log reason + gateway refund ID in `audit_logs`. | P1 |
| **PAY-05** | **View-Only, Time-Limited Delivery & Content Protection** | **Zero downloads allowed** — private Supabase Storage bucket (`public = false`), **never** expose raw PDF URLs or download buttons. **Time-limited access (`expires_at` required on every entitlement; admin can extend/revoke).** Render E-material pages server-side/canvas-only with `Cache-Control: no-store`. Apply **dynamic forensic watermark** (viewer **Name + Username/ID + IST Timestamp**) tiled diagonally across every E-material page and quiz screen. Apply browser deterrents: disable right-click, `user-select: none`, drag/drop, block `Ctrl/Cmd+P`, `Ctrl/Cmd+S`, `Ctrl/Cmd+C`, hide on `@media print`, and blur content on window `blur` / `visibilitychange` / `PrintScreen`. Log view events (`material_views`). *(Honest web limit: browsers **cannot** guarantee blocking OS screenshots or a second phone camera.)* | P0 |

---

### Module 7 — Core State Machines

```mermaid
stateDiagram-v2
    direction LR
    state "Attendance Session" as ATT {
        [*] --> OPEN
        OPEN --> CLOSED: Staff closes / auto-timeout
        CLOSED --> OPEN: Admin reopens (audited)
    }

    state "School Mark" as MRK {
        [*] --> PENDING: Student submits
        PENDING --> APPROVED: Staff/Admin approves
        PENDING --> REJECTED: Staff/Admin rejects
        REJECTED --> PENDING: Student resubmits
        APPROVED --> CORRECTION_REQUESTED: Student requests fix
        CORRECTION_REQUESTED --> APPROVED: Approved (updated) / Denied (kept)
    }

    state "Payment Order" as PAY {
        [*] --> CREATED
        CREATED --> PAID: Verified callback/webhook
        CREATED --> FAILED: Gateway fail
        CREATED --> EXPIRED: Timeout
        PAID --> REFUNDED: Refund processed (entitlement revoked)
    }
```

---

## 4. Role-Based Access Control (RBAC) Matrix

Permissions **must** be enforced both in **Next.js server handlers/actions** and in **PostgreSQL Row-Level Security (RLS)**. Hiding UI buttons is never authorization.

| Capability | Public | Admin | Staff | Student |
|---|---|---|---|---|
| View public site, courses, legal pages | Yes | Yes | Yes | Yes |
| Submit enquiry | Yes | Yes | Yes | Yes |
| Manage students / staff / academic structure | No | Yes | No | No |
| View students (incl. student/parent phone) | No | All | Assigned batches only | Self only |
| Manage sessions / schedules | No | All | View assigned | View own batch |
| Display rotating staff attendance QR | No | Yes | No | No |
| Scan QR to mark own staff attendance | No | Optional | Yes | No |
| Mark / edit student attendance in app | No | Yes (audited) | Assigned batches freely (audited) | No |
| Log daily teaching progress | No | View/edit all | Create/edit own (24h) | No |
| Enter / edit / publish tuition marks | No | All | Assigned batches/subjects freely (audited) | View own published |
| Submit school marks / correction request | No | Review/edit | Review | Own only |
| Create / manage quizzes | No | All | Assigned batches/subjects | Attempt assigned |
| Manage E-materials & grant manual access | No | All | No (v1) | Browse catalogue |
| Purchase E-materials (WhatsApp v1 / Razorpay 5b) | WhatsApp v1 / `BUYER` 5b | No | No | Yes |
| View paid E-materials (view-only, watermarked) | No | All | Preview assigned? (P2) | Entitled only (incl. `BUYER`) |
| Manage fee plans, record payments, void receipts | No | All | No | No |
| View fees & download non-GST receipts | No | All | No | Own only |
| Publish announcements | No | All | Assigned batches | Read own |
| View analytics | No | Academy-wide | Assigned batches | Own (+ anon batch avg) |
| View `audit_logs` | No | Read-only | No | No |

---

## 5. Key Sequence Flows

### 5.1 Staff QR Check-In & In-App Student Attendance

```mermaid
sequenceDiagram
    participant A as Admin Screen
    participant API as Next.js API
    participant DB as PostgreSQL
    participant S as Staff Portal

    loop Every 10–15s at Academy Desk
        A->>API: GET /api/admin/staff-qr/token
        API-->>A: Fresh HMAC token (TTL 25–30s)
    end
    S->>API: POST /api/staff/check-in (QR token)
    API->>API: Verify JWT, token HMAC & expiry
    API->>DB: INSERT staff_attendance_records UNIQUE(staff_id, check_date)
    alt Valid & first scan today
        DB-->>API: Check-in recorded
        API-->>S: 201 Checked in
    else Expired / Duplicate
        API-->>S: 400 / 409 Clear error reason
    end
    Note over S,DB: Student attendance is marked directly inside Staff Portal
    S->>API: PUT /api/staff/sessions/:id/attendance (batch roster)
    API->>DB: Upsert student rows + append audit_logs diff
    API-->>S: 200 Roster saved
```

### 5.2 Razorpay E-Material Purchase & Idempotent Webhook

```mermaid
sequenceDiagram
    participant U as Student Browser
    participant API as Next.js API
    participant RZP as Razorpay
    participant DB as PostgreSQL

    U->>API: POST /api/orders (material_id or package_id)
    API->>DB: Fetch authoritative price (paise); check not already owned
    API->>RZP: Create Order (amount, currency INR, receipt)
    RZP-->>API: razorpay_order_id
    API->>DB: Insert payment_orders (status=CREATED)
    API-->>U: Order details + public key_id
    U->>RZP: Complete payment in Checkout modal
    par Client callback path
        U->>API: POST /api/orders/verify (order_id, payment_id, signature)
        API->>API: Verify HMAC-SHA256 signature
    and Webhook path (authoritative fallback)
        RZP->>API: POST /api/webhooks/razorpay (X-Razorpay-Signature)
        API->>API: Verify webhook HMAC on raw body
    end
    API->>DB: Single TX: lock order, mark PAID if CREATED, upsert entitlement(s)
    API-->>U: 200 Access unlocked (idempotent on retries)
```

---

## 6. Proposed Technology Stack & Engineering Standards

| Layer | Technology | Rationale |
|---|---|---|
| Framework | **Next.js (App Router)** + **TypeScript (strict)** | Unified frontend + API routes + SSR SEO for public site |
| UI & Styling | **Tailwind CSS** + accessible component primitives (e.g., shadcn/ui / Radix) | Fast, consistent, mobile-first UI |
| Validation | **Zod** (shared client/server schemas) | Single source of truth for request & form validation |
| Database & Auth | **Supabase** (PostgreSQL + Auth + Private Storage + RLS) | Managed relational integrity, built-in RBAC at DB layer |
| Migrations | **Supabase CLI** versioned SQL files in `supabase/migrations/` | Reproducible schema across local/staging/prod |
| Payments | **Razorpay** (Standard Checkout + Webhooks) | Best fit for Indian UPI/cards/netbanking |
| Email | **Resend** or **Brevo** (free tier) | Reliable invite/reset emails beyond Supabase's tiny default SMTP |
| PDF Generation | Server-side library (e.g., `@react-pdf/renderer` or `pdf-lib`) | Lightweight, serverless-safe (avoid headless Chromium cold starts) |
| QR Code | `qrcode` (server/client gen) + `html5-qrcode` / `@zxing/browser` (scan) | Reliable mobile browser scanning |
| Testing | **Vitest** (unit/API) + **Supabase local/pgTAP** (RLS) + **Playwright** (E2E) | Protects critical auth, payment, and attendance invariants |
| Hosting | **Cloudflare Pages/Workers** | Commercial sales allowed on free tier; start on default `*.workers.dev`/`*.pages.dev` subdomain, add custom domain + full SEO later |
| Team Workflow | GitHub PRs, squash merge, Conventional Commits, Husky + lint-staged + commitlint, CI | Keeps `main` deployable with 3–4 devs |

---

## 7. Data Architecture & Security Model

### 7.1 Core Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--|| PROFILES : has
    USERS ||--o| STUDENTS : "is (role=STUDENT)"
    USERS ||--o| STAFF : "is (role=STAFF)"
    ACADEMIC_YEARS ||--o{ BATCHES : contains
    BOARDS ||--o{ BATCHES : defines
    BATCHES ||--o{ BATCH_ENROLLMENTS : tracks
    STUDENTS ||--o{ BATCH_ENROLLMENTS : enrolled
    BATCHES ||--o{ STAFF_ASSIGNMENTS : assigned
    STAFF ||--o{ STAFF_ASSIGNMENTS : teaches
    SUBJECTS ||--o{ STAFF_ASSIGNMENTS : covers
    BATCHES ||--o{ SESSIONS : schedules
    SESSIONS ||--o{ ATTENDANCE_RECORDS : records
    STAFF ||--o{ STAFF_ATTENDANCE_RECORDS : checks_in
    STUDENTS ||--o{ ATTENDANCE_RECORDS : attends
    STUDENTS ||--o{ STUDENT_MARKS : earns
    EXAMINATIONS ||--o{ STUDENT_MARKS : groups
    STUDENT_MARKS ||--o{ MARK_VERIFICATIONS : audited
    QUIZZES ||--o{ QUIZ_QUESTIONS : contains
    QUIZZES ||--o{ QUIZ_ATTEMPTS : receives
    STUDENTS ||--o{ QUIZ_ATTEMPTS : submits
    MATERIAL_PACKAGES ||--o{ PACKAGE_MATERIALS : bundles
    MATERIALS ||--o{ PACKAGE_MATERIALS : included
    USERS ||--o{ PAYMENT_ORDERS : places
    PAYMENT_ORDERS ||--o{ MATERIAL_ENTITLEMENTS : unlocks
    STUDENTS ||--o{ FEE_RECORDS : owes
    FEE_RECORDS ||--o{ FEE_PAYMENTS : receives
    FEE_PAYMENTS ||--|| RECEIPTS : issues
```

### 7.2 Key Tables & Mandatory Constraints

| Domain | Tables | Critical Constraints & Notes |
|---|---|---|
| Identity & Consent | `profiles`, `consent_records`, `students`, `staff` | `profiles.id` FK → `auth.users.id`; `username` UNIQUE; `active_session_id` (enforces single-device login for `STUDENT`/`BUYER`); `role IN ('ADMIN','STAFF','STUDENT','BUYER')`; `must_change_password` flag for admin-issued temp passwords; `students.admission_no` UNIQUE; `parent_phone` non-unique (siblings); `consent_records` tracks minor guardian consent |
| Academics | `academic_years`, `boards`, `subjects`, `batches`, `batch_enrollments`, `staff_assignments`, `sessions`, `progress_updates` | Effective-dated `batch_enrollments` (`joined_at`, `left_at`) so transfers never corrupt history; pre-seeded Matric/CBSE boards & 7th–12th grades; `batches.code` UNIQUE |
| Attendance | `staff_attendance_qr`, `staff_attendance_records`, `attendance_records` | **Staff QR:** `UNIQUE(staff_id, check_date)` prevents duplicate daily check-in; rotating secret stored server-side only. **Student roster:** `UNIQUE(session_id, student_id)`; `status IN ('PRESENT','ABSENT','LATE','EXCUSED')`; every edit logged in `audit_logs` |
| Exams & Marks | `examinations`, `student_marks`, `mark_verifications`, `mark_correction_requests` | `CHECK (obtained_marks >= 0 AND obtained_marks <= max_marks)`; `is_absent` flag distinct from `0`; `origin IN ('TUITION','SCHOOL')`; soft lock when `status = 'APPROVED'` |
| Quizzes | `quizzes`, `quiz_questions`, `quiz_options`, `quiz_assignments`, `quiz_attempts`, `quiz_responses` | **`UNIQUE(quiz_id, student_id, attempt_no)`**; `expires_at` enforced server-side; **default `reveal_policy = 'AFTER_DEADLINE'`**; **never expose `is_correct` to student client before reveal policy allows** |
| Materials & Commerce | `material_categories`, `materials`, `material_packages`, `package_materials`, `payment_orders`, `payment_transactions`, `refunds`, `material_entitlements`, `material_views` | `material_entitlements.source IN ('MANUAL_WHATSAPP','RAZORPAY','FREE','ADMIN_GRANT')`; **`expires_at timestamptz NOT NULL`** (time-limited viewing window); `materials.default_access_days`; **`UNIQUE(razorpay_order_id)`**, **`UNIQUE(razorpay_payment_id)`**; `amount_paise` integer (`> 0` for paid); status `ACTIVE`/`EXPIRED`/`REVOKED`; private storage object key only (zero direct downloads) |
| Fees & Receipts | `fee_records`, `fee_payments`, `receipts` | **`UNIQUE(receipt_number)`** generated atomically per FY (`SWA/YYYY-YY/NNNN`); `receipts.snapshot_json` immutable; voiding sets `voided_at`/`void_reason` (no deletes) |
| Comms & Audit | `announcements`, `announcement_reads`, `enquiries`, `audit_logs` | `audit_logs` is append-only (no `UPDATE`/`DELETE` policies for any app role) |

### 7.3 PostgreSQL RLS Principles

1. **Default deny:** RLS enabled on **every** public table; zero anonymous read access except explicitly safe public catalog/course views.
2. **Helper functions:** Indexed `SECURITY DEFINER` helpers (with explicit `search_path = ''`) for `current_role()`, `is_staff_for_batch(batch_id)`, and `is_student_enrolled(batch_id)`.
3. **Quiz answer protection:** Student queries read questions/options through a safe view or server route that strips `is_correct`.
4. **Service role discipline:** Supabase `service_role` key used **only** inside trusted server routes (webhooks, order finalization, admin seeding) — **never** imported into client bundles.
5. **Storage RLS:** Private bucket `materials` + `school-mark-proofs`; downloads brokered strictly through server-issued short-lived signed URLs.

---

## 8. Security, Privacy & Compliance

### 8.1 Application Security Checklist

- Strict server-side input validation (Zod) and parameterized SQL only.
- Security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`).
- Rate limiting on `/login`, `/api/enquiries`, `/api/attendance/scan`, `/api/orders`, and `/api/materials/:id/download`.
- Webhook signature verification on **raw request body** with constant-time comparison (`crypto.timingSafeEqual`).
- File upload validation: MIME + magic-byte check, max size (e.g., 25 MB for e-materials, 5 MB for mark proofs), randomized storage keys.
- Audit log entries for: login/role changes, account deactivation, manual attendance edits, mark edits/verifications, fee records, receipt voids, material refunds, price changes.

### 8.2 Minor Data Privacy (India DPDP Act, 2023)

Because students are **7th–12th standard (predominantly under 18)**, the platform must:

- Record **verifiable parent/guardian contact and consent** before activating a minor's account.
- Practice **data minimization** — do **not** collect GPS location, biometric data, or unnecessary personal details in v1 (prefer rotating QR + optional classroom PIN over location tracking).
- Publish a plain-language **Privacy Notice** naming a grievance/contact point at Skill Wings Academy.
- Define a **retention & deletion policy** (e.g., deactivate on exit, purge non-statutory personal data on parent request while keeping legally required financial receipts anonymized/archived).
- Never expose one student's marks, phone, email, or photo to another student or unauthenticated visitor.

---

## 9. Non-Functional Requirements (Measurable Targets)

| Category | Target / SLA | Validation Method |
|---|---|---|
| **Capacity** | 100 active students; burst of **35–40 concurrent quiz submissions / portal loads** + staff QR check-ins | Load test script (k6 / autocannon) against staging |
| **Performance** | Public pages LCP < 2.5s on 4G mobile; API `p95` < 500 ms; QR scan confirm < 1.5s | Lighthouse CI + staging timing |
| **Responsiveness** | First-class UX at `360×640` (budget Android), `390×844` (iPhone), `768px` tablet, `1280px+` desktop | Playwright multi-viewport suite |
| **Availability** | 99.5% monthly uptime target (best-effort on chosen free/low-cost host) | External uptime ping monitor |
| **Backups & DR** | Automated daily `pg_dump` encrypted backup to off-platform storage (GitHub Actions artifact/R2), 30-day retention, **1 tested restore before launch** | Documented restore drill |
| **Browser Support** | Latest 2 versions of Chrome/Android, Safari/iOS, Edge, Firefox | Manual + Playwright check |
| **Accessibility** | WCAG 2.1 AA basics: keyboard nav, color contrast ≥ 4.5:1, labeled forms, focus states | Lighthouse / axe audit |

---

## 10. Constraints & Free-Tier Reality Check

### 10.1 Project Constraints

- **Development fee:** ₹0 (volunteer/student team build).
- **Maintenance simplicity:** Academy staff are non-technical; admin UX must be clear and forgiving.
- **No unnecessary complexity:** Modular monolith (Next.js + Supabase) — no microservices, no Kubernetes, no separate mobile app in v1.

### 10.2 Free-Tier Reality Check *(Critical Before Production Launch)*

> **Zero development cost ≠ zero operating cost once real payments launch.**

| Service | Free-Tier Limitation | Impact on SWA | Mitigation / Recommendation |
|---|---|---|---|
| **Vercel Hobby** | **Prohibits commercial use** (paid e-material sales violate ToS) | Legal/suspension risk when Razorpay goes live | Use **Cloudflare Pages/Workers** (commercial OK on free tier) or budget for **Vercel Pro** when commerce launches |
| **Supabase Free** | Pauses after **7 days of inactivity**; **no automated daily backups**; 500 MB DB; 1 GB Storage; 5 GB egress | Site outage during holidays; data loss risk; tight PDF storage limit | Scheduled keep-alive ping + automated daily `pg_dump` backup via GitHub Actions; compress PDFs or store large PDFs on **Cloudflare R2** (10 GB free, $0 egress) |
| **Supabase Built-in Auth SMTP** | Tiny hourly email cap | Student onboarding emails fail in batches | Integrate **Resend** (free tier: 3,000 emails/mo) or **Brevo** + admin-shareable one-time invite links |
| **Razorpay** | ~2% + GST per transaction; KYC needs PAN, bank account & live legal policy pages | Net margin slightly below sticker price; cannot go live without legal pages | Factor fee into pricing; build legal pages in Phase 1; start in Razorpay Test Mode |
| **Domain & SEO** | Default Cloudflare subdomain initially (`*.workers.dev` / `*.pages.dev`); custom domain ~₹600–₹1,200/yr later | Full SEO indexing/branding improves once custom domain is added | Keep `NEXT_PUBLIC_APP_URL` env-driven for 1-line domain cutover + Search Console rollout later |

---

## 11. API Surface Outline

Grouped by domain (exact OpenAPI/Zod contracts maintained alongside code in `docs/api/`):

- **Public:** `GET /api/health`, `POST /api/enquiries`, `GET /api/courses`, `GET /api/materials`
- **Admin:** `/api/admin/staff-qr/token`, `/api/admin/staff-attendance`, `/api/admin/students`, `/api/admin/students/import`, `/api/admin/staff`, `/api/admin/batches`, `/api/admin/subjects`, `/api/admin/sessions`, `/api/admin/fees`, `/api/admin/payments`, `/api/admin/receipts/:id/pdf`, `/api/admin/receipts/:id/void`, `/api/admin/materials`, `/api/admin/packages`, `/api/admin/entitlements`, `/api/admin/refunds`, `/api/admin/enquiries`, `/api/admin/announcements`, `/api/admin/analytics`, `/api/admin/audit-logs`
- **Staff:** `/api/staff/check-in`, `/api/staff/sessions`, `/api/staff/sessions/:id/attendance`, `/api/staff/progress`, `/api/staff/tests` & `/marks`, `/api/staff/school-marks/verify`, `/api/staff/quizzes` & `/submissions`
- **Student / Buyer:** `/api/student/dashboard`, `/api/student/attendance`, `/api/student/timetable`, `/api/student/school-marks`, `/api/student/results`, `/api/student/analytics`, `/api/student/quizzes/:id/start|save|submit`, `/api/materials/:id/view-page`, `/api/student/fees`, `/api/student/receipts/:id/pdf`
- **Commerce & Webhooks:** `POST /api/orders`, `POST /api/orders/verify`, `POST /api/webhooks/razorpay`

All mutating endpoints verify session + role + Zod schema; payment/order/attendance endpoints enforce idempotency.

---

## 12. Phased Delivery Roadmap (3–4 Developer Team)

```mermaid
flowchart LR
    P0["Phase 0: Repo & Design"] --> P1["Phase 1: Foundation"]
    P1 --> P2["Phase 2: Academy Core"]
    P2 --> P3["Phase 3: Classroom Ops"]
    P3 --> P4["Phase 4: LMS & Quizzes"]
    P4 --> P5["Phase 5: Commerce & Fees"]
    P5 --> P6["Phase 6: Analytics & Launch"]
```

| Phase | Scope | Key Exit Gate |
|---|---|---|
| **Phase 0 — Repo & Design** | Team workflow, CI/CD, PRD sign-off, wireframes, DB schema ADR | P0 questions answered; CI green; PR protection active |
| **Phase 1 — Foundation** | Next.js + TS + Tailwind scaffold, Supabase setup & migrations, Auth/RBAC, Admin seed, Public site + legal pages + Enquiry form | Roles route correctly; RLS unit tests pass; Lighthouse mobile ≥ 85 |
| **Phase 2 — Academy Core** | Admin CRUD for students (with CSV import), staff, years/boards/subjects/batches, effective-dated enrollments, sessions/timetable | Can onboard 100 sample students cleanly; batch overlap check works |
| **Phase 3 — Classroom Ops** | Staff & Student dashboards, Admin rotating QR for **staff check-in**, in-app **student attendance roster** (audited), tuition marks, school-mark verification, daily progress | Staff QR check-in rejects expired/duplicate scans; audited roster edits work cleanly |
| **Phase 4 — LMS & Quizzes** | Quiz builder, server-timed attempts with auto-save/auto-eval, answer-reveal policy, announcements, private material library (free items) | Client cannot read `is_correct`; timer enforced server-side |
| **Phase 5 — Commerce & Fees** | Paid e-material marketplace & bundles, Razorpay order/verify/webhook, refunds/revocation, manual fee plans & partial payments, immutable FY PDF receipts | Duplicate webhook test creates 1 entitlement; failed pay grants 0; PDF receipt gap-free |
| **Phase 6 — Analytics & Launch** | Student/batch/financial reports + CSV export, backup + restore drill, security audit, E2E suite, UAT with academy staff, prod deploy | Zero critical/high security issues; all Section 13 gates green |

**Recommended Parallel Tracks (3–4 Devs):**

- Track A: Database, RLS, Migrations, Auth, Security & Payments
- Track B: Admin Portal & Academy Core UI
- Track C: Staff & Student Portals (Staff QR check-in, Student roster, Marks, Quizzes)
- Track D (if 4th dev / shared): Public Site, Legal Pages, Design System, Automated Testing & CI/CD

---

## 13. Release Acceptance Criteria (Go-Live Gates)

- **Auth & Isolation:** Every role accesses only its portal; RLS integration tests prove Staff cannot read unassigned batches and Students cannot read peers' records, quiz answers, or other receipts.
- **QR Attendance:** Rotating QR works for **staff check-in** on Android Chrome & iOS Safari; expired/duplicate scans fail clearly; **staff can mark/edit student batch rosters** in-app with audit logs.
- **Marks & Verification:** Verified school marks cannot be overwritten directly by students; correction request flow works; tuition mark edits are attributed & timestamped.
- **Quizzes:** Server enforces duration & deadline; duplicate final submissions blocked; `is_correct` never leaked before reveal policy permits.
- **Payments & Files:** Verified payment unlocks entitlement exactly once; failed payment unlocks nothing; duplicate webhook is idempotent; refund revokes access; direct storage URL access is denied.
- **Fees & Receipts:** Partial payments compute exact balance; receipt numbers are unique & sequential per FY; voiding preserves history; PDF downloads correctly on mobile.
- **Operations & Legal:** Legal policy pages live; daily DB backup running + 1 restore drill verified; responsive smoke test passed on 360px mobile & desktop.

---

## 14. Post-Launch Success Metrics (KPIs)

| Metric | Target (First 60 Days Post-Launch) |
|---|---|
| Active student onboarding | ≥ 90% of enrolled students logged in at least once |
| QR attendance adoption | ≥ 90% of classroom sessions recorded via platform (≤ 15% manual fallback) |
| Spreadsheet replacement | 100% of fee receipts & tuition marks generated in platform |
| E-material payment reliability | ≥ 99% verified webhook-to-entitlement success rate; 0 duplicate grants |
| Mobile performance | Median QR scan confirmation < 1.5s; zero P0/P1 auth or data-leak bugs |
| Staff usability | Teachers complete daily attendance + progress log in < 2 minutes |

---

## 15. Out of Scope (v1.0) & Risk Register

### 15.1 Explicitly Out of Scope for v1

Native Android/iOS apps · Separate Parent dashboard *(SMS/WhatsApp updates manual for now)* · Live video classes / conferencing · AI tutoring or AI quiz generation · Automated WhatsApp / SMS gateways · Full double-entry accounting / GST filing · Biometric attendance · Offline-first attendance sync · Subjective/descriptive auto-grading · Automated school-board mark scraping.

### 15.2 Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Proxy / buddy attendance via live screenshot forwarding | Med | Med | 10–15s rotating HMAC QR + 25–30s TTL; live roster headcount spot-check |
| Fake payment confirmation / webhook replay | Med | Critical | Server-side signature verification + idempotent DB transaction + unique gateway IDs |
| Paid PDF piracy / screenshots / link sharing | High | Med | Private bucket + view-only canvas streaming (`no-store`, zero download button) + tiled forensic watermark (Name/ID/Email/Time) + blur on blur/print CSS + Terms revocation clause. **Honest note:** browsers cannot guarantee blocking OS screenshots or a second phone camera. |
| Minor data exposure / DPDP non-compliance | Low | Critical | Parental consent log, strict RLS, no GPS collection, security & privacy audit before launch |
| Free-tier suspension / data loss (Vercel Hobby / Supabase pause) | High | High | Commercial-friendly hosting decision before paid launch + keep-alive + daily off-site `pg_dump` |
| Sole admin account lockout | Low | High | Two recovery paths + documented owner break-glass procedure |
| Scope creep delaying core launch | High | Med | Strict phase exit gates; hold all Section 15.1 items out of v1 |

---

## 16. Locked Decisions Log *(All P0 / P1 / P2 Resolved)*

All 15 product decisions were resolved on **2026-12-23** before Phase 1 development:

| # | Tier | Topic | Locked Decision |
|---|---|---|---|
| **1** | P0 | **E-Material Buyers** | **Staged:** v1 uses public showcase → **"Buy on WhatsApp"** (pre-filled text) → manual payment screenshot → Admin creates `BUYER` (or assigns `STUDENT`) account with temp password (forced change on login) & grants entitlement (`MANUAL_WHATSAPP`). Phase 5b upgrades to automated **Razorpay** checkout (`RAZORPAY`). |
| **2** | P0 | **Production Hosting** | **Cloudflare Pages/Workers** (commercial sales allowed on free tier). |
| **3** | P0 | **Fee Structure** | **Mixed** — monthly, term-wise, and one-time course fee plans + optional discounts; partial payments allowed. |
| **4** | P0 | **Academic Catalog** | **Dynamic in Admin DB** — pre-seed 7th–8th Maths, 9th–10th Matric & CBSE, 11th–12th Matric; fully editable by Admin. |
| **5** | P0 | **GST / Tax Receipts** | **Non-GST receipts** (small tuition academy, ~100 students, no GST registration). |
| **6** | P1 | **Staff Edit Permissions** | Staff can **edit freely** for assigned batches (attendance & tuition marks); **every edit is logged in `audit_logs`**. |
| **7** | P1 | **Staff Privacy Scope** | Staff **can see student & parent phone numbers** for their assigned batches only (zero cross-batch access). |
| **8** | P1 | **QR Attendance Policy** | *(Superseded by #19)* QR is **for staff self-attendance only**; no GPS tracking. Staff mark students manually in-app. |
| **9** | P1 | **E-Material & Quiz Protection** | **Zero downloads** on E-materials and quizzes; view-only watermarked rendering + browser anti-copy/print/blur deterrents. *(OS screenshots / second-phone photos cannot be guaranteed blocked on web — documented honestly.)* |
| **10** | P1 | **Quiz Answer Reveal** | **Teacher-configurable per quiz**, default **`AFTER_DEADLINE`**. |
| **11** | P1 | **Existing Data Migration** | **Both** manual single-add and **bulk CSV import** (with dry-run preview). |
| **12** | P1 | **Domain & SEO** | Launch on **default Cloudflare subdomain**; keep canonical URL env-driven for custom domain + full SEO push once traction grows. |
| **13** | P2 | **Batch Comparisons** | **Anonymized batch average/rank only** (never show peers' names or individual scores). |
| **14** | P2 | **Notification Channels** | **In-app announcements + transactional email** (login invites, password resets via Resend/Brevo free tier). |
| **15** | P2 | **Refund Policy** | **Non-refundable once account/material access is granted** (refunds only for duplicate payment or technical error). |

| **16** | P0 | **Login Identifier & Reset** | **Custom unique `username` + password** (forced temp-password change on first login); siblings allowed (non-unique `parent_phone`). Forgot password → Admin issues one-time temp password (email reset optional if user has email). |
| **17** | P0 | **Single-Device Session** | **Single active session** enforced for `STUDENT` and `BUYER` accounts (new login logs out old device to prevent credential sharing). |
| **18** | P0 | **E-Material Access Expiry** | **Time-limited viewing (`expires_at`)** configurable per material by Admin (e.g., 30/90/180 days or fixed exam date), with manual extension support. |
| **19** | P0 | **QR Attendance Scope** | **QR is for STAFF self-attendance only** (Admin displays rotating QR; Staff scan to check in). **Staff mark student attendance manually in-app** (audited roster); students view read-only history. |
| **20** | P1 | **Visual Branding** | Reuse legacy **`logo.png`** (restored from local backup into Phase 1 `public/logo.png`) + build a **fresh modern UI system** (light/dark, mobile-first). |
| **21** | P1 | **Dev Tooling & Envs** | Keep **`npm`** + **2 free Supabase projects** (`swa-dev` & `swa-prod`) + **Cloudflare Pages/Workers free tier**. |

> *Remaining minor content supplied during Phase 1 UI build:* exact subject names per class/board and final academy WhatsApp number confirmation. Zero open product or architecture blockers remain.

---

## 17. Appendix

### 17.1 Glossary

- **AMS:** Academy Management System (students, staff, batches, schedules, attendance, fees).
- **LMS:** Learning Management System (quizzes, materials, academic tracking).
- **RLS:** PostgreSQL Row-Level Security — database-enforced access control per user/row.
- **HMAC:** Hash-based Message Authentication Code (used to sign rotating QR tokens & verify Razorpay webhooks).
- **DPDP Act 2023:** India's Digital Personal Data Protection Act governing personal data (including children under 18).
- **FY:** Indian Financial Year (1 April – 31 March), used for sequential fee receipt numbering.

### 17.2 Summary of Upgrades from `PRD.txt` v1.0 → `PRD.md` v2.0

- Fixed broken numbering and merged duplicate/scattered context.
- Added verified academy facts from legacy site (marked for confirmation).
- Resolved buyer-role contradiction explicitly (P0 #1).
- Added India **DPDP Act 2023** minor privacy compliance & mandatory **Razorpay legal policy pages**.
- Added **Free-Tier Reality Check** (Vercel Hobby non-commercial rule, Supabase pause/backups, Auth SMTP limits).
- Added Mermaid **Architecture, State Machines, QR Attendance Sequence, Payment Webhook Sequence, ER Diagram, and Roadmap**.
- Added **edge cases** (manual QR fallback, effective-dated batch transfers, immutable receipt snapshots, server-timed quizzes, sole-admin recovery, UTC/IST timezone).
- Added **API Surface Outline**, **Quantitative NFRs**, **measurable KPIs**, and **prioritized P0/P1/P2 Open Questions**.

---

**Document Status:** PRD v2.2 — Architecture-Ready Baseline (All 21 decisions locked)  
**Next Step:** Pause legacy Vercel integration → Set up `swa-dev` & `swa-prod` Supabase projects → Scaffold Phase 1 (Next.js + TS + Tailwind + Supabase + Cloudflare adapter + restore `logo.png`).
