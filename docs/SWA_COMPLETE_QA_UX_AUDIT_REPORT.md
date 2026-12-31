# Skill Wings Academy — Complete QA, Security, Performance & UI/UX Audit Report

**Audit Date:** 31 Dec 2026
**Repository:** `https://github.com/Nitishm2126/swa` (`E:\Projects\swa website fldr`)
**Production Worker URL:** `https://skill-wings-academy.optimus-backend1.workers.dev`
**Baseline Commit:** `525bc73ccf650fa823af22c3afa4de973fc1afd6`

---

## Section 1 — GitHub Comparison

| Item                        | Value                                                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local Branch                | `main`                                                                                                                                                  |
| Local `HEAD` Commit         | `525bc73ccf650fa823af22c3afa4de973fc1afd6`                                                                                                              |
| Remote `origin/main` Commit | `525bc73ccf650fa823af22c3afa4de973fc1afd6`                                                                                                              |
| Commit Author               | `Praveen Balaji G <giripraveen5975@gmail.com>`                                                                                                          |
| Commit Date                 | `Thu Dec 31 01:12:23 2026 +0530`                                                                                                                        |
| Commit Message              | `fix: redirect sign-out using request origin and clear cookie (#17)`                                                                                    |
| Ahead / Behind              | `0 ahead / 0 behind`                                                                                                                                    |
| Latest Commit Changed File  | `src/app/api/auth/logout/route.ts` (+14 / -4 lines)                                                                                                     |
| Initial Working Tree        | Clean (`nothing to commit, working tree clean`)                                                                                                         |
| Synchronization Status      | Local repository already contained latest remote commits (`#15`, `#16`, `#17`). No destructive git commands were run; no changes were pushed to GitHub. |

---

## Section 2 — Architecture Audit

- **Frontend Architecture:** Next.js App Router rendered via **Vinext (`@vinext/cloudflare` v1.5.1)** + **React 19.3.1** + **Tailwind CSS v4.1.4** (`@tailwindcss/vite` + Vite 8.0.0) with `lucide-react` icons, `qrcode` generation, and `html5-qrcode` camera scanning. Deployed as a unified SSR + API Cloudflare Worker (`skill-wings-academy`).
- **Backend Architecture:** Route handlers under `src/app/api/**` running inside Cloudflare Workers (`nodejs_compat`), validated with **Zod (`^3.25.0`)**, and guarded by `requireApiRole()` (`src/lib/auth/api-guard.ts`) and staff batch/student scoping helpers (`src/lib/auth/staff-scope.ts`).
- **Database:** **Cloudflare D1** (`skill-wings-db`, binding `DB`, schema in `migrations/0001_initial_schema.sql`, `0002_seed.sql`, `0003_rate_limits.sql`) using parameterized SQL statements (`db.prepare(...).bind(...)`) and UTC ISO-8601 timestamps with `Asia/Kolkata` (IST) display formatting. _(Note: The repository originally planned Supabase PostgreSQL in `PRD.md`, and migrated database + auth to Cloudflare D1 in commit `c6e5352`, retaining optional private Supabase Storage fallback alongside Cloudflare R2 in `src/lib/storage/materials-storage.ts`.)_
- **Authentication & Sessions:** Custom username + PBKDF2-SHA256 password hashing (`src/lib/auth/password.ts`, 100,000 iterations, 16-byte random salt) with opaque 32-byte random session tokens stored SHA-256 hashed in `auth_sessions` (`swa_sid` `HttpOnly` `SameSite=Lax` cookie). Enforces single active session for `STUDENT` and `BUYER` roles via `profiles.active_session_id` and forced password change via `must_change_password`.
- **External Integrations:** WhatsApp deep-links (`wa.me`) for v1 enquiries/E-materials; Razorpay Orders/Verify/Webhook REST & HMAC-SHA256 verification (`src/lib/security/razorpay.ts`) staged for Phase 5b; private R2 / Supabase Storage for E-material PDFs and school-mark proofs.

---

## Section 3 — PRD Feature Coverage

| ID              | Feature                                | Expected Behaviour (PRD v2.2)                                                                                                                                                              | Actual Implementation                                                                                                | Test Status                                 |
| --------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **PUB-01**      | Homepage                               | Hero, courses, faculty, resources, enquiry CTA, SEO/JSON-LD                                                                                                                                | `src/app/page.tsx`, `src/app/layout.tsx`                                                                             | Pass (Live + Local Chrome)                  |
| **PUB-02**      | About & Courses                        | Vision/methodology, filterable catalog (7th–12th, Matric/CBSE, subject)                                                                                                                    | `src/app/about/page.tsx`, `src/components/courses-catalog.tsx`                                                       | Pass (Live + Local Chrome)                  |
| **PUB-03**      | Contact & Enquiry                      | Form with honeypot, rate limit, DB persistence, WhatsApp fallback                                                                                                                          | `src/components/enquiry-form.tsx`, `/api/enquiries`                                                                  | Pass (Validation + Rate Limit tested)       |
| **PUB-04**      | E-Material Catalogue                   | Browse free/paid resources, WhatsApp CTA (v1) + Razorpay (5b)                                                                                                                              | `src/app/materials/page.tsx`, `src/lib/db/public-materials.ts`                                                       | Pass (Live + Local Chrome)                  |
| **PUB-05**      | Legal & Policy Pages                   | Terms, Privacy (minor data), Refund, Digital Delivery                                                                                                                                      | `src/app/legal/{terms,privacy,refunds,delivery}/page.tsx`                                                            | Pass (Live + Local Chrome)                  |
| **PUB-06**      | Auth Entry & Temp Reset                | Unified `/login`, forced `/change-password`, no public signup                                                                                                                              | `src/app/login/page.tsx`, `src/app/change-password/page.tsx`                                                         | Pass (Local Chrome + Unit/API)              |
| **AUTH-01..06** | Accounts, Single-Session, DPDP Consent | Admin-seeded onboarding, single-device `STUDENT`/`BUYER`, soft deactivation, `consent_records`                                                                                             | `src/lib/auth/session.ts`, `/api/admin/students`, `/api/admin/users`                                                 | Pass (Unit + Local E2E)                     |
| **ADM-01**      | Executive Overview                     | Live KPIs: students, staff, batches, today's sessions, today/30d attendance, pending/monthly fees, quiz submissions, verifications, enquiries                                              | `src/app/admin/page.tsx` _(upgraded to include all live metrics)_                                                    | Pass (Local Chrome E2E)                     |
| **ADM-02**      | Student Management                     | Single add + CSV dry-run import, filters, 360° profile, effective-dated batch transfers                                                                                                    | `src/components/admin-students-panel.tsx`, `src/app/admin/students/[id]/page.tsx` _(single-add form + modals added)_ | Pass (Local Chrome E2E)                     |
| **ADM-03**      | Staff Management                       | Staff CRUD, batch/subject assignments, deactivate/reset PW                                                                                                                                 | `src/components/admin-staff-panel.tsx`, `/api/admin/staff`                                                           | Pass (Local Chrome E2E)                     |
| **ADM-04**      | Academic Structure                     | Manage academic years, boards, subjects, batches                                                                                                                                           | `src/components/admin-academics-panel.tsx`, `src/components/admin-batches-panel.tsx`                                 | Pass (Local Chrome E2E)                     |
| **ADM-05**      | Sessions & Timetable                   | Single & recurring weekly sessions, status notes, staff/room overlap checks                                                                                                                | `src/components/admin-sessions-panel.tsx`, `/api/staff/sessions`                                                     | Pass (Local Chrome E2E)                     |
| **ADM-06**      | Daily Progress Review                  | Filter staff teaching logs & syllabus %                                                                                                                                                    | `src/app/admin/progress/page.tsx`                                                                                    | Pass (Local Chrome E2E)                     |
| **ADM-07**      | E-Materials & Entitlements             | Upload PDF, publish/archive, grant/extend/revoke `MANUAL_WHATSAPP` access, view logs                                                                                                       | `src/components/admin-materials-panel.tsx`, `/api/admin/materials`, `/api/admin/entitlements`                        | Pass (Local Chrome E2E)                     |
| **ADM-08**      | Fee Management                         | Mixed plans, discounts, partial/full payments, status tracking                                                                                                                             | `src/components/admin-fees-panel.tsx`, `/api/admin/fees`                                                             | Pass (API Regression + Local Chrome)        |
| **ADM-09**      | Non-GST PDF Receipts                   | Sequential FY numbers (`SWA/YYYY-YY/NNNN`), immutable snapshot, void workflow                                                                                                              | `/api/admin/fees/[id]/payments`, `/api/admin/receipts/[id]/void`, `ReceiptPrintButton`                               | Pass (Unit + Local Chrome)                  |
| **ADM-10**      | Analytics & Exports                    | CSV exports (`students`, `enquiries`, `fees`, `attendance`) + print PDF receipts                                                                                                           | `/api/admin/exports`                                                                                                 | Pass (Code + Local Chrome)                  |
| **ADM-11**      | Announcements & Audit Logs             | Targeted notices + filterable read-only `audit_logs`                                                                                                                                       | `src/components/announcements-panel.tsx`, `src/components/admin-audit-logs-panel.tsx`                                | Pass (Local Chrome E2E)                     |
| **STF-01..02**  | Staff Overview & QR Check-In           | Daily rotating HMAC QR scan, late cutoff flag                                                                                                                                              | `src/app/staff/page.tsx`, `src/components/staff-checkin-scanner.tsx`, `/api/staff/check-in`                          | Pass (Unit + Local Chrome)                  |
| **STF-03**      | Student Attendance Roster              | One-tap in-app marking & editing for assigned batches (audited)                                                                                                                            | `src/components/staff-attendance-roster.tsx`, `/api/staff/sessions/[id]/attendance`                                  | Pass (Local Chrome E2E + API Regression)    |
| **STF-04**      | Daily Progress Logs                    | Topic, syllabus %, homework, remarks                                                                                                                                                       | `src/components/staff-progress-panel.tsx`, `/api/staff/progress`                                                     | Pass (Local Chrome E2E)                     |
| **STF-05**      | Tuition Test Marks                     | Create test, marks grid, `ABSENT` distinct from `0`                                                                                                                                        | `src/components/staff-marks-panel.tsx`, `/api/staff/exams/[id]/marks`                                                | Pass (API Regression + Local Chrome)        |
| **STF-06**      | School Marks Verification              | Approve/reject student submissions + correction requests                                                                                                                                   | `src/components/staff-verify-panel.tsx`, `/api/staff/school-marks`                                                   | Pass (Local Chrome E2E)                     |
| **STF-07**      | Quiz Management                        | MCQ builder, reveal policy (`AFTER_DEADLINE` default), results & item accuracy                                                                                                             | `src/components/staff-quizzes-panel.tsx`, `/api/staff/quizzes`                                                       | Pass (Local Chrome E2E)                     |
| **STF-08**      | Scoped Student Records                 | Assigned batches only with student & parent phone numbers                                                                                                                                  | `src/app/staff/students/page.tsx`, `/api/staff/students` _(newly added)_                                             | Pass (Local Chrome E2E)                     |
| **STU-01..07**  | Student Portal                         | Overview, calendar/subject attendance, school marks + proofs + corrections, tuition results + anonymized rank, timetable, server-timed quizzes + review, protected materials, fee receipts | `src/app/student/**`, `src/components/student-*.tsx`                                                                 | Pass (API Regression + Local Chrome)        |
| **PAY-01..05**  | Buyer & Content Protection             | Buyer `/library` (active & expired), Razorpay dual HMAC verify/webhook, `ContentGuard` watermark + anti-copy/blur/print deterrents                                                         | `src/app/library/page.tsx`, `src/components/content-guard.tsx`, `/api/payments/razorpay/*`                           | Pass (Unit + API Regression + Local Chrome) |

---

## Section 4 — Role-Based Testing

**Credential Availability Note:** Passwords for `admin.demo`, `staff.demo`, `student.demo`, and `buyer.demo` are not stored in the repository (good security practice). Authenticated live tests on `https://skill-wings-academy.optimus-backend1.workers.dev` are therefore **Blocked** awaiting test passwords. To verify every role end-to-end without touching production, all 4 roles were provisioned with ephemeral test credentials inside a local Miniflare D1 database and tested in headless Chrome against the production build on `http://localhost:4173`.

- **Admin (`admin.demo`):** Verified login (`200 -> /admin`), all 15 `/admin/*` pages rendered cleanly with 0 console errors and 0 horizontal overflow (`320px`, `375px`, `768px`, `1440px`), `AdminSettingsForm` save (`PATCH /api/admin/settings` -> saved & audited), and mobile drawer navigation.
- **Staff (`staff.demo`):** Verified login (`200 -> /staff`), all 9 `/staff/*` pages (including new `/staff/students`), verified `StaffAttendanceRoster` renders student name/admission/parent phone and saves via `POST /api/staff/sessions/[id]/attendance`, and verified cross-role block (`GET /admin` -> `/staff`, `GET /api/admin/students` -> `403`).
- **Student (`student.demo`):** Verified login (`200 -> /student`), all 9 `/student/*` pages, verified quiz enrollment & reveal policy enforcement via API regression tests, and verified cross-role blocks (`GET /admin` -> `/student`, `GET /staff` -> `/student`, `GET /api/staff/students` -> `403`).
- **Buyer (`buyer.demo`):** Verified login (`200 -> /library`), active & expired entitlement display with `ContentGuard`, and cross-role blocks (`GET /student` -> `/library`, `GET /admin` -> `/library`, `GET /api/staff/sessions` -> `403`).

---

## Section 5 — API Testing

### Live Production Endpoint Checks (`https://skill-wings-academy.optimus-backend1.workers.dev`)

| Endpoint                                                                                                                                  | HTTP Method      | Expected Status | Actual Status             | Result                 |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------------- | ------------------------- | ---------------------- |
| `/api/health`                                                                                                                             | `GET`            | `200`           | `200` (`dbHealthy: true`) | Pass                   |
| `/`, `/courses`, `/materials`, `/about`, `/contact`, `/login`, `/legal/*`                                                                 | `GET`            | `200`           | `200`                     | Pass                   |
| `/admin`, `/staff`, `/student`, `/library` (unauth)                                                                                       | `GET`            | `307 -> /login` | `307 -> /login`           | Pass                   |
| `/api/auth/login` (invalid short payload)                                                                                                 | `POST`           | `400`           | `400`                     | Pass                   |
| `/api/auth/login` (nonexistent user)                                                                                                      | `POST`           | `401`           | `401`                     | Pass                   |
| `/api/auth/change-password` (unauth)                                                                                                      | `POST`           | `401`           | `401`                     | Pass                   |
| `/api/enquiries` (honeypot / invalid payload)                                                                                             | `POST`           | `400`           | `400`                     | Pass                   |
| `/api/catalog/options`, `/api/announcements` (unauth)                                                                                     | `GET`            | `401`           | `401`                     | Pass                   |
| `/api/admin/{students,staff,batches,academics,fees,materials,entitlements,enquiries,settings,audit-logs,exports,staff-qr/token}` (unauth) | `GET`            | `401`           | `401`                     | Pass                   |
| `/api/admin/users` (unauth `POST` vs `PATCH`)                                                                                             | `POST` / `PATCH` | `405` / `401`   | `405` / `401`             | Pass                   |
| `/api/staff/check-in` (unauth)                                                                                                            | `POST`           | `401`           | `401`                     | Pass                   |
| `/api/staff/{sessions,exams,progress,quizzes,school-marks}` (unauth)                                                                      | `GET`            | `401`           | `401`                     | Pass                   |
| `/api/student/{quizzes,school-marks}` (unauth)                                                                                            | `GET`            | `401`           | `401`                     | Pass                   |
| `/api/materials/test-id/view` (unauth)                                                                                                    | `GET`            | `401`           | `401`                     | Pass                   |
| `/api/payments/razorpay/{order,verify}` (unauth)                                                                                          | `POST`           | `401`           | `401`                     | Pass                   |
| `/api/payments/razorpay/webhook` (no secret configured)                                                                                   | `POST`           | `503`           | `503`                     | Pass (Phase 5b staged) |

### Authenticated & Mutation API Regression Checks (Vitest + Local D1)

| Endpoint                                                                       | HTTP Method     | Expected Status                | Actual Status         | Result |
| ------------------------------------------------------------------------------ | --------------- | ------------------------------ | --------------------- | ------ |
| `/api/admin/settings` (`ADMIN` vs `STAFF`)                                     | `PATCH` / `PUT` | `200` / `403`                  | `200` / `403`         | Pass   |
| `/api/admin/staff-qr/token` (`ADMIN` vs `STAFF`)                               | `GET`           | `200` / `403`                  | `200` / `403`         | Pass   |
| `/api/admin/staff` (`POST` returns `username`)                                 | `POST`          | `201`                          | `201`                 | Pass   |
| `/api/staff/sessions/:id/attendance` (cross-batch vs enrolled)                 | `POST` / `PUT`  | `403` / `200`                  | `403` / `200`         | Pass   |
| `/api/staff/exams/:id/marks` (>max, null non-absent, wrong batch)              | `POST`          | `400` / `400` / `403`          | `400` / `400` / `403` | Pass   |
| `/api/student/quizzes/:id/attempt` (unassigned batch, `AFTER_DEADLINE` review) | `POST` / `GET`  | `403` / `200 (revealed:false)` | `403` / `200`         | Pass   |
| `/api/admin/payments/refund` (duplicate refund)                                | `POST`          | `409`                          | `409`                 | Pass   |
| `/api/admin/fees/:id/payments` (overpayment guard)                             | `POST`          | `400`                          | `400`                 | Pass   |

---

## Section 6 — Bug Report

| #   | Bug Description                                                                                          | Severity            | Root Cause                                                                                                                                                        | Fix Implemented                                                                                                                                                                           | Verification Result                                                          |
| --- | -------------------------------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1   | `AdminSettingsForm` failed with `405 Method Not Allowed` when saving                                     | **Critical**        | Client sent `PUT /api/admin/settings`, while route only exported `GET` and `PATCH`                                                                                | Updated `src/components/admin-settings-form.tsx` to send `PATCH` and exported `PUT = PATCH` in `src/app/api/admin/settings/route.ts`                                                      | Verified in Vitest (`200`) & Chrome E2E (`adminSettingsSave: true`)          |
| 2   | `StaffAttendanceRoster` failed with `405 Method Not Allowed` on save                                     | **Critical**        | Client sent `PUT /api/staff/sessions/[id]/attendance`, while route only exported `GET` and `POST`                                                                 | Updated `src/components/staff-attendance-roster.tsx` to send `POST` and exported `PUT = POST` in `src/app/api/staff/sessions/[id]/attendance/route.ts`                                    | Verified in Vitest (`200`) & Chrome E2E (`saved: true`)                      |
| 3   | `StaffAttendanceRoster` displayed `"Student"` and blank admission/phone for every row                    | **High**            | UI read nested `row.student.profiles.full_name`, whereas API returns flat `{ full_name, admission_no, parent_phone }`                                             | Updated `RosterEntry` & `SessionOption` mapping in `src/components/staff-attendance-roster.tsx`                                                                                           | Verified in Chrome E2E (`hasStudentName: true`)                              |
| 4   | `AdminQrDisplay` never showed today's staff check-ins or cutoff time                                     | **High**            | `GET /api/admin/staff-qr/token` omitted `cutoffTimeIst`, `checkDateIst`, and `todayCheckIns`                                                                      | Updated `src/app/api/admin/staff-qr/token/route.ts` to query `academy_settings` and `staff_attendance_records` joined with `profiles`                                                     | Verified in Vitest (`todayCheckIns` populated)                               |
| 5   | `StaffCheckInScanner` always showed `"ON TIME"` even for late check-ins                                  | **High**            | UI read `result.checkIn?.is_late` while API returns top-level `isLate`/`minutesLate` (and `record.is_late` if duplicate)                                          | Updated `src/components/staff-checkin-scanner.tsx` to read both API shapes                                                                                                                | Verified via typecheck & code inspection                                     |
| 6   | `AdminStaffPanel` printed `@undefined` after creating faculty                                            | **High**            | `POST /api/admin/staff` returned `{ ok: true, id }` without `username`                                                                                            | Added `username: parsed.data.username` in `src/app/api/admin/staff/route.ts` and fallback in `AdminStaffPanel`                                                                            | Verified in Vitest (`201`, `username === 'kavitha.math'`)                    |
| 7   | `requireApiRole` did not enforce `must_change_password`                                                  | **High (Security)** | Temp-password users were redirected in SSR `requireRole()` but could still call `/api/**` directly                                                                | Added `must_change_password` check returning `403` in `src/lib/auth/api-guard.ts` + server guard in `/change-password`                                                                    | Verified in Vitest (`403`)                                                   |
| 8   | Any student could start/submit a quiz from another batch                                                 | **High (Security)** | `POST /api/student/quizzes/[id]/attempt` lacked `quiz_assignments` + `batch_enrollments` check                                                                    | Added `isStudentAssignedToQuiz()` guard + question/option ownership validation + `GET` reveal-policy review                                                                               | Verified in Vitest (`403`)                                                   |
| 9   | Tablet header (`768px`) caused `834px > 768px` horizontal overflow on public pages                       | **Medium (UX)**     | Desktop 4-link nav + buttons rendered at `md:` (`768px`) exceeded container width                                                                                 | Switched desktop nav/mobile toggle breakpoint to `lg:` (`1024px`) in `src/components/site-header.tsx`                                                                                     | Verified in Chrome CDP across all 10 public routes (`overflowViewports: []`) |
| 10  | Missing validation on tuition marks, fee overpayments, duplicate refunds, and cross-batch roster entries | **Medium**          | Routes trusted client `student_id` arrays, null/over-max marks, overpayment amounts, and already-refunded orders                                                  | Added strict server-side guards in `staff/exams/[id]/marks`, `staff/sessions/[id]/attendance`, `admin/fees/[id]/payments`, `admin/payments/refund`, and `student/school-marks/[id]/proof` | Verified in Vitest (`400`/`403`/`409`)                                       |
| 11  | Missing UI workflows present in PRD / backend                                                            | **Medium**          | No single-student onboarding form in UI, no receipt void UI, no material publish/archive toggle, no staff student directory (`STF-08`), `window.prompt()` dialogs | Added single-student tab, accessible `Modal`s, receipt void modal, material publish/archive controls, enquiry filters/notes, and `/staff/students`                                        | Verified in build + Chrome E2E                                               |

---

## Section 7 — UI/UX Transformation (Design System v2.0)

### 1. Design System Architecture (`src/app/globals.css` & `src/components/ui/*`)

- **Dual-Theme Surface & Brand Palette:**
  - **Light Mode (Studio Porcelain):** `#F6F8FC` canvas, `#FFFFFF` elevated cards with hairline `#E2E8F2` borders, Crest Royal Blue `#15468A`, Primary Action Crimson `#D91E3A`, Laurel Gold `#9A6B13`, Success `#0E7446`, Primary Text `#0F172A`, Secondary Text `#334155`, Muted `#64748B`.
  - **Dark Mode (Deep Obsidian Slate):** `#070B12` canvas, `#0E1522` surface, `#141D2E` elevated surface with specular top hairline (`rgba(255,255,255,0.06)`), luminous Royal Indigo `#2563EB` primary buttons with `#FFFFFF` text, translucent `#93C5FD` active sidebar pills (`rgba(59,130,246,0.16)` with left indicator bar), Crimson `#F43F5E`, Gold `#EAB354`, Emerald `#34D399`.
- **Typography Scale:** `Plus Jakarta Sans` for crisp UI/display headings (`letter-spacing: -0.025em`), `Source Serif 4` italic editorial accents on Hero & Login headlines, and `IBM Plex Mono` (`font-variant-numeric: tabular-nums`) for fee amounts (`₹`), admission numbers, scores, and countdown timers.
- **Reusable Component Primitives:**
  - Upgraded `StatCard` (`src/components/ui/stat-card.tsx`), `Badge` (`src/components/ui/badge.tsx` with dot indicators), `Modal` (`src/components/ui/modal.tsx` scrollable body on mobile), `EmptyState` (`src/components/ui/empty-state.tsx` with dot-matrix architectural backdrop), and `AlertBanner` (`src/components/ui/alert-banner.tsx`).
  - Added `FormField` (`src/components/ui/form-field.tsx`), `TableShell`, `AttendanceRing`, and `MetricBar` (`src/components/ui/data-viz.tsx`), plus loading `SkeletonCard` / `SkeletonRows` (`src/components/ui/skeleton.tsx`).

### 2. Branding & Global Shell Upgrades

- **Academy Crest (`src/components/brand-seal.tsx`):** Replaced dull `#c9c9c9` logo backing with a luminous white circle + Laurel Gold border ring so the academy emblem reads cleanly in both dark and light headers.
- **Public Navigation & Footer (`src/components/site-header.tsx`, `src/components/site-footer.tsx`):** Added sleek admissions top bar, frosted sticky header with segmented desktop pill navigation (`lg:`), accessible mobile drawer (`<1024px`), and structured 12-column dark navy footer.
- **Workspace Rail (`src/components/portal-shell.tsx`, `src/components/{admin,staff,student}-nav.ts`):** Transformed flat sidebar links into a full-height sticky Workspace Rail with grouped sections (`Command`, `Academics`, `People & Attendance`, `Finance & Library`, `Communications`, `Governance` for Admin; `Workspace`, `Daily Ops`, `Teaching & Marks`, `Notices` for Staff; `My Academy`, `Assessments`, `Library & Fees`, `Notices` for Student), left accent indicators, top breadcrumb bar, and user profile switcher footer. Added custom `sidebarFooter` card for Buyer `/library` DRM session status & support actions.

### 3. Pages & Components Redesigned

- **Public Website (`src/app/page.tsx`, `courses/page.tsx`, `materials/page.tsx`, `about/page.tsx`, `contact/page.tsx`, `courses-catalog.tsx`, `enquiry-form.tsx`):** Added editorial Hero with serif accent, non-wrapping `7th–12th` / `Matric & CBSE` / `6–8 PM` stats strip, Bento Platform Experience showcase (`study-desk.jpg` spotlight + QR Attendance, Timed MCQ Quizzes, Verified School Marks, Watermarked Notes & Non-GST Receipts cards), left-accented faculty cards, upgraded course filter bar, and explicit `FormField`-labelled enquiry controls.
- **Authentication (`src/app/login/page.tsx`, `change-password-form.tsx`):** Split studio layout with dot-grid backdrop, role routing showcase cards, and labelled inputs with password visibility toggles.
- **Admin Console (`src/app/admin/page.tsx`, `admin/progress/page.tsx`, and all `admin-*.tsx` panels):** Added **Academy Health & Collections** band (`AttendanceRing` + `MetricBar` driven strictly by real D1 counts), non-truncated StatCards, collection progress bars on fee records, and explicit `FormField` labels across Students, Staff, Fees, Batches, and Settings.
- **Staff Portal (`src/app/staff/page.tsx`, `staff/students/page.tsx`, and all `staff-*.tsx` panels):** Added Daily QR Check-In callout banner, non-truncated `"Pending Scan"` KPI card, Step 1 / Step 2 flow cards, and empty-state cards.
- **Student & Buyer Portals (`src/app/student/page.tsx`, `student/{results,attendance,fees,timetable,materials}/page.tsx`, `src/app/library/page.tsx`, `student-*.tsx`):** Added Cohort Snapshot banner with `AttendanceRing` (`src/app/student/page.tsx`), `MetricBar` School-vs-Tuition comparisons (`student/results`), elevated `EmptyState`s, and Buyer library KPI cards + DRM sidebar panel.

### 4. Before-and-After Screenshot Comparison Summary

Headless Chrome screenshots (`1440×900` desktop & `375×812` mobile) were captured across Public, Login, Admin, Staff, Student, and Buyer screens before and after the redesign in both **Dark** and **Light** themes:

- **Fixed Truncation Defects:** Eliminated clipped `StatCard` titles/subtitles seen in before-screenshots (`"Not chec..."` -> `"Pending Scan"`, `"0 late check-in(s) tod..."` -> full legible lines).
- **Fixed Form Labelling & Clipping:** Replaced placeholder-only narrow inputs in `AdminStudentsPanel` (`"Parent / Guardian Nan"`) and `AdminFeesPanel` with full explicit `<FormField>` uppercase labels and spacious responsive grids.
- **Fixed Dark-Mode Contrast:** Removed `dark:text-[#080e18]` / `dark:text-[#0d131c]` overrides across 16 components and `admin/progress/page.tsx` so primary Royal Blue buttons always pair `#FFFFFF` text cleanly on `#15468A` / `#2563EB`, and active dark-mode sidebar items use crisp luminous blue pills instead of heavy neon blocks.
- **Eliminated 1-Link Buyer Void & Admin Sidebar Overflow:** Added Buyer DRM sidebar card and tightened Admin grouped rail vertical spacing so all 14 navigation links remain visible without scrolling on `1440×900`.

### 5. Interaction, Responsive & Accessibility Verification

- **Motion Discipline (`src/app/globals.css`):** Strictly GPU-composited `transform` and `opacity` transitions (`cubic-bezier(0.23, 1, 0.32, 1)` under `280ms`), pointer-gating (`@media (hover: hover) and (pointer: fine)`), and `@media (prefers-reduced-motion: reduce)` parity.
- **Responsive Sweep (9 Viewports × 4 Roles):** Verified zero console errors and zero horizontal overflow at `320px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, and `1920px` (resolved a `320px` CSS Grid intrinsic-width overflow in `StaffQuizzesPanel` by adding `min-width: 0` globally to `.input-field` and responsive grid classes).
- **Accessibility:** Explicit `<label htmlFor>` pairings via `FormField`, ARIA `role="dialog"` modals with `Escape` handling, focus-visible outlines, and `aria-current="page"` navigation links.

---

## Section 8 — Performance

- **Measured Local Production Build (`http://localhost:4173`, Chrome CDP 1440x900):**
  - **TTFB:** `29 ms` (pre-fix `57 ms`)
  - **First Contentful Paint (FCP):** `132 ms` (pre-fix `240 ms`)
  - **DOMContentLoaded:** `52 ms` (pre-fix `106 ms`)
  - **Page Load:** `108 ms` (pre-fix `198 ms`)
  - **Initial Transfer Size:** `73 KB` across `47` resources
- **Optimizations Applied:** Added `fetchPriority="high"` and `decoding="async"` on hero imagery (`src/app/page.tsx`, `src/app/login/page.tsx`), removed `dangerouslySetInnerHTML` SVG injection in `AdminQrDisplay` in favor of `toDataURL` `<img>` with explicit `width`/`height`, eliminated `transition: all` in favor of GPU-composited properties, and reduced layout shift risks with explicit dimensions and aspect containers.
- **Note on Lighthouse & Image Assets:** Full Google Lighthouse CLI (`lighthouse`) was not installed in the workspace; `public/images/modern-library.jpg` (`854 KB`) and `public/images/hero-library.jpg` (`516 KB`) remain JPEG files per strict asset preservation rules and are recommended for future WebP/AVIF compression (`<150 KB`) to further improve 4G mobile LCP.

---

## Section 9 — Security

- **Confirmed Findings Fixed:**
  - `requireApiRole()` (`src/lib/auth/api-guard.ts`) now blocks API access (`403`) whenever `must_change_password` is `true`, and `/change-password` redirects unauthenticated requests server-side to `/login`.
  - `POST /api/student/quizzes/[id]/attempt` now verifies student enrollment in `quiz_assignments` + `batch_enrollments` and validates `question_id` / `selected_option_id` ownership; `is_correct` is never selected on `START` and `GET` review respects `reveal_policy`.
  - `POST /api/staff/sessions/[id]/attendance` and `POST /api/staff/exams/[id]/marks` verify submitted `student_id`s belong to the target batch.
  - `AdminQrDisplay` no longer injects SVG markup via `dangerouslySetInnerHTML`.
- **Verified Existing Controls:** Live Worker headers return `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(self), microphone=(), geolocation=()`. Parameterized D1 SQL prevents SQL injection, `toCsv()` neutralizes CSV formula injection, and Razorpay signatures use `constantTimeEqual`.
- **Remaining Security Notes:** `Content-Security-Policy` in `src/middleware.ts` currently includes `'unsafe-inline' 'unsafe-eval'` in `script-src` for Next/Vite compatibility; when Phase 5b Razorpay Checkout launches, add `https://checkout.razorpay.com` to `script-src` and tighten `'unsafe-eval'` if unused in production bundles.

---

## Section 10 — Final Test Results

- **Unit & API Regression Suite (`npm test`):**
  - `tests/core.test.ts`: **14 / 14 passed**
  - `tests/api-security-regression.test.ts`: **8 / 8 passed**
  - `tests/repo-hygiene.test.mjs`: **4 / 4 passed**
  - **Total Automated Tests Passed:** **26 / 26** (`0` failed, `0` skipped)
- **Static & Build Gates:**
  - `npm run typecheck` (`tsc --noEmit`): **Passed**
  - `npm run lint` (`eslint . && markdownlint-cli2`): **Passed**
  - `npm run format:check`: **Passed**
  - `npm run build` (`vite build`): **Passed**
- **Browser E2E & Responsive Checks (Headless Chrome CDP):**
  - Live unauthenticated API & SSR audit (`48` checks against `workers.dev`): **48 / 48 passed** (`503` on `/api/payments/razorpay/webhook` expected because Phase 5b webhook secret is not yet configured).
  - Public/auth responsive & interactive suite (`10` routes × `9` viewports + interactive form/filter/menu tests on `http://localhost:4173`): **Passed** (`0` overflow, `0` console errors).
  - Local 4-role authenticated Chrome E2E (`admin.demo`, `staff.demo`, `student.demo`, `buyer.demo` across `34` portal routes + cross-role isolation + Settings save + Attendance roster save + Mobile drawer): **Passed** (`0` overflow, `0` console errors; `/api/admin/staff-qr/token` returned expected `503` locally without `QR_HMAC_SECRET`).
  - Live production authenticated role E2E (`workers.dev`): **Blocked** (demo account passwords not present in repo).

---

## Section 11 — Remaining Issues

1. **Live Production Role Credentials:** Obtain valid test passwords for `admin.demo`, `staff.demo`, `student.demo`, and `buyer.demo` to run authenticated smoke tests directly against `https://skill-wings-academy.optimus-backend1.workers.dev`.
2. **Hero Image Asset Weight:** `public/images/modern-library.jpg` (`854 KB`) and `public/images/hero-library.jpg` (`516 KB`) should be compressed or converted to WebP/AVIF for faster 4G mobile LCP.
3. **Phase 5b Razorpay Environment Secrets:** `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` are intentionally unconfigured in the live Worker until Razorpay KYC/go-live; add `https://checkout.razorpay.com` to CSP `script-src` before enabling Checkout.
4. **Remote Chrome DevTools / Lighthouse CI:** Enable Chrome remote debugging (or add `@playwright/test` + Lighthouse CI to `.github/workflows/ci.yml`) for continuous automated visual/performance gating on PRs.

---

## Section 12 — Final Production Readiness Assessment

**Assessment: Ready with minor issues** _(for v1 WhatsApp-assisted launch once deployed and smoke-tested with live demo credentials)_.

All 26 automated unit/API/hygiene tests, TypeScript checks, ESLint, Prettier, production build, and local 4-role Chrome E2E + 9-viewport responsive checks (`0` console errors, `0` horizontal overflows in both light & dark modes) passed. All critical and high functional/security bugs found during the audit have been fixed and the complete UI/UX transformation across all public, auth, Admin, Staff, Student, and Buyer screens has been verified locally. Before marking final production sign-off on the live Cloudflare Worker, deploy these changes (with user approval) and execute one authenticated smoke pass using the live `admin.demo`, `staff.demo`, `student.demo`, and `buyer.demo` credentials.

---

## Section 13 — Modified & Created Files Inventory

- **Created UI & Test Files:**
  - `src/components/ui/data-viz.tsx`, `src/components/ui/form-field.tsx`, `src/components/ui/skeleton.tsx`, `src/components/ui/alert-banner.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/empty-state.tsx`, `src/components/ui/modal.tsx`, `src/components/ui/stat-card.tsx`
  - `src/app/api/staff/students/route.ts`, `src/app/staff/students/page.tsx`
  - `src/components/change-password-form.tsx`
  - `tests/api-security-regression.test.ts`
  - `docs/SWA_COMPLETE_QA_UX_AUDIT_REPORT.md`
- **Modified Application & Component Files:**
  - Styles & Config: `src/app/globals.css`, `.gitignore`, `eslint.config.mjs`, `.markdownlint-cli2.jsonc`, `src/lib/auth/api-guard.ts`
  - Public & Auth Pages: `src/app/page.tsx`, `src/app/courses/page.tsx`, `src/app/materials/page.tsx`, `src/app/about/page.tsx`, `src/app/contact/page.tsx`, `src/app/login/page.tsx`, `src/app/change-password/page.tsx`, `src/components/site-header.tsx`, `src/components/site-footer.tsx`, `src/components/brand-seal.tsx`, `src/components/theme-toggle.tsx`, `src/components/courses-catalog.tsx`, `src/components/enquiry-form.tsx`
  - Portal Shells & Navs: `src/components/portal-shell.tsx`, `src/components/admin-nav.ts`, `src/components/staff-nav.ts`, `src/components/student-nav.ts`, `src/components/announcements-panel.tsx`, `src/components/material-reader-button.tsx`, `src/components/receipt-print-button.tsx`
  - Admin Console & APIs: `src/app/admin/page.tsx`, `src/app/admin/progress/page.tsx`, `src/components/admin-academics-panel.tsx`, `src/components/admin-audit-logs-panel.tsx`, `src/components/admin-batches-panel.tsx`, `src/components/admin-enquiries-panel.tsx`, `src/components/admin-fees-panel.tsx`, `src/components/admin-materials-panel.tsx`, `src/components/admin-qr-display.tsx`, `src/components/admin-sessions-panel.tsx`, `src/components/admin-settings-form.tsx`, `src/components/admin-staff-panel.tsx`, `src/components/admin-students-panel.tsx`, `src/app/api/admin/fees/route.ts`, `src/app/api/admin/fees/[id]/payments/route.ts`, `src/app/api/admin/materials/route.ts`, `src/app/api/admin/payments/refund/route.ts`, `src/app/api/admin/settings/route.ts`, `src/app/api/admin/staff/route.ts`, `src/app/api/admin/staff-qr/token/route.ts`
  - Staff, Student & Buyer Portals & APIs: `src/app/staff/page.tsx`, `src/components/staff-attendance-roster.tsx`, `src/components/staff-checkin-scanner.tsx`, `src/components/staff-marks-panel.tsx`, `src/components/staff-progress-panel.tsx`, `src/components/staff-quizzes-panel.tsx`, `src/components/staff-verify-panel.tsx`, `src/app/api/staff/exams/[id]/marks/route.ts`, `src/app/api/staff/sessions/[id]/attendance/route.ts`, `src/app/student/page.tsx`, `src/app/student/attendance/page.tsx`, `src/app/student/fees/page.tsx`, `src/app/student/materials/page.tsx`, `src/app/student/results/page.tsx`, `src/app/student/timetable/page.tsx`, `src/components/student-quizzes-panel.tsx`, `src/components/student-school-marks-panel.tsx`, `src/app/api/student/quizzes/[id]/attempt/route.ts`, `src/app/api/student/school-marks/[id]/proof/route.ts`, `src/app/library/page.tsx`
