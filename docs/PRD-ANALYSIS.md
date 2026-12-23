# PRD Analysis: Skill Wings Academy (`PRD.txt` v1.0 → `PRD.md` v2.0)

This report audits the initial draft ([PRD.txt v1.0 (archived at `d24ab35`)](https://github.com/Nitishm2126/swa/blob/d24ab35ae2cd9995d470fa448bd46efae4e9d198/PRD.txt), 1,153 lines) and documents every gap, contradiction, risk, and real-world engineering constraint addressed in [PRD.md](../PRD.md) (v2.0).

---

## Executive Verdict

`PRD.txt` v1.0 is a **strong functional brainstorm** — the module breakdown (Public, Admin, Staff, Student, QR Attendance, Marketplace, Fees/Receipts) and core security instincts (server-side payment verification, RLS, short-lived QR tokens, audit logs) are genuinely well thought out.

However, it is **not yet build-ready** for a 3–4 developer team because of **5 critical gaps** (legal/minor privacy, a role contradiction on e-material buyers, free-tier licensing/backup traps, missing edge cases/state machines, and vague NFRs/KPIs).

| Area | v1.0 Score | Key Issue | v2.0 Fix |
|---|---|---|---|
| Product Vision & Scope | 8/10 | Clear goals; mixes known facts into Open Questions | Pre-filled verified academy facts from legacy site (marked for confirmation) |
| Functional Completeness | 7/10 | Happy paths only; missing manual fallbacks & legal pages | Added state machines, edge cases, manual QR fallback, policy pages, refund revocation |
| Role & Auth Consistency | 5/10 | Contradiction: public buyers vs no self-signup | Explicitly defined Buyer decision (recommended Option A: enrolled students only for MVP) |
| Security & Compliance | 5/10 | No mention of minors / DPDP Act 2023 or Razorpay KYC pages | Added DPDP Act 2023 section, parental consent, legal pages checklist, rate-limit table |
| Architecture & Cost Reality | 5/10 | Assumes free tier handles commercial sales & auto-backups | Flagged Vercel Hobby non-commercial rule, Supabase 7-day pause & backup gap, SMTP limit |
| Data Model & API Readiness | 4/10 | Table names only; no constraints, timezone, or API surface | Added ER diagram, key constraints, `Asia/Kolkata` + UTC rule, RLS summary, API outline |
| NFRs, Testing & Metrics | 4/10 | Qualitative words ("efficiently", "concurrent") | Added concrete SLAs, KPI targets, test pyramid, and 3–4 dev delivery cadence |
| Formatting & Structure | 5/10 | Broken heading numbering (3→Module 2–6→4→5→10.1→11.1→12.1) | Clean sequential numbering, Mermaid diagrams, glossary, changelog |

---

## Critical Issues Found in `PRD.txt` v1.0

### 1. Legal & Minor Privacy Compliance Missing (Severity: **Critical**)

- **Issue**: Students are in **7th–12th standard (roughly ages 12–18 — minors)**. `PRD.txt` does not mention India's **Digital Personal Data Protection (DPDP) Act, 2023**, parental/guardian consent, data minimization, breach handling, or account deletion/retention policies.
- **Risk**: Collecting personal info, marks, attendance, and potentially **GPS location** (Open Question #6) for minors without verifiable parental consent creates legal and reputational exposure.
- **Fix in v2.0**: Added Section 8.2 (DPDP Act 2023 compliance), recommended **against** classroom GPS tracking in favor of rotating QR + optional classroom PIN, and added parent/guardian contact + consent timestamp fields.

### 2. Contradiction: Public E-Material Purchases vs. Closed Registration (Severity: **High**)

- **Issue**:
  - Section 1.3 & 8.1 state **public visitors** can purchase E-materials.
  - Section 4.4 states **student accounts cannot be publicly self-registered**.
  - Section 8.2 step 3 says *"User logs in or creates an account through the authorized process."*
  - RBAC matrix (Section 4) only allows `STUDENT` to purchase — no `BUYER` role exists.
- **Fix in v2.0**: Flagged as **P0 Decision #1** with two clean options:
  - **Option A (Recommended for MVP)**: Restrict purchases to enrolled students only; public visitors browse catalogue + submit enquiry.
  - **Option B (Phase 5 extension)**: Introduce a dedicated `BUYER` role with email/OTP signup that grants *only* marketplace access (never LMS/attendance/portal data).

### 3. Free-Tier Hosting & Cost Contradictions (Severity: **High**)

- **Issue**: `PRD.txt` targets "Zero Development Cost" using Vercel + Supabase free tiers while expecting **paid E-material sales via Razorpay** and **database backups** (Section 10.4).
  - **Vercel Hobby plan** forbids commercial use (selling digital goods qualifies as commercial).
  - **Supabase Free tier** pauses inactive projects after 7 days, caps DB at 500 MB & Storage at 1 GB, and **does not provide automated daily backups**.
  - **Supabase Auth default SMTP** is strictly rate-limited and unsuitable for onboarding bursts (e.g., 100 students at launch).
  - **Razorpay KYC** requires mandatory public legal pages (*Terms & Conditions, Privacy Policy, Refund & Cancellation Policy, Digital Delivery Policy, Contact Us*), business bank account, and PAN — none of which were in Module 1.
- **Fix in v2.0**: Added Section 10.2 (*Free-Tier Reality Check & Cost Forecast*) with explicit mitigations (Cloudflare Workers/Pages or Vercel Pro, scheduled GitHub Actions `pg_dump` backups + keep-alive, Resend/Brevo free SMTP tier, Razorpay policy pages in Module 1).

### 4. Missing Edge Cases & Operational Fallbacks (Severity: **High**)

- **QR Attendance**: No fallback for dead phone, no camera, or poor mobile data inside class; no rule for *when* absent records are created; no rotating-token cadence to defeat live screen-sharing/photo forwarding.
- **Mid-year student batch transfer**: Updating `batch_id` in place would corrupt historical attendance and test reports; requires effective-dated enrollment (`joined_at`, `left_at`, `is_active`).
- **Quiz integrity**: No server-side deadline/timer enforcement, no draft auto-save on network drop, no late-submission or attempt-limit policy.
- **Fee receipts**: No gap-free financial-year numbering format (`SWA/2026-27/0001`), no void/credit-note flow (never hard-delete issued receipts), no immutable snapshot so later profile edits don't rewrite past receipts.
- **Sole admin lockout**: No documented break-glass recovery process.
- **Timezone ambiguity**: Never specifies UTC storage + `Asia/Kolkata` (IST) display.

### 5. Quantitative Targets, Data Model & Team Execution Gaps (Severity: **Medium**)

- **Missing numbers**: "efficiently", "concurrent logins", "minimal technical assistance" cannot be tested.
- **Missing schema details**: Lists table names only — no unique constraints (e.g., `UNIQUE(session_id, student_id)` for attendance, `UNIQUE(razorpay_order_id)` for idempotency), missing tables (`boards`, `academic_years`, `refunds`, `material_downloads`, `mark_correction_requests`, `consent_records`, `notifications`).
- **Missing API & delivery plan**: No endpoint inventory, no migration workflow, no test pyramid (unit + RLS + E2E), no phase exit gates for a 3–4 person team.
- **Known facts left as "Open Questions"**: The legacy website already revealed location (Ambattur, Chennai), founder (Abinaya), contact/WhatsApp (`+91 99764 61455`), and grades/boards (7th–8th Maths; 9th–10th Matric & CBSE; 11th–12th Matric).

---

## Structural & Editorial Issues Fixed

1. **Broken section numbering** in `PRD.txt`: `3` → `MODULE 2–6` → `4` → `5` (with `10.1`–`10.5`) → `6` (with `11.1`–`11.3`) → `7` (with `12.1`–`12.5`) → `8`–`15`. Re-numbered sequentially (`1` through `16`).
2. **Markdown formatting defect**: Missing closing `**` on the final line of `PRD.txt` and missing trailing newline.
3. **Success Metrics vs. Acceptance Criteria**: Separated pass/fail launch gates (Section 13) from measurable post-launch KPIs with numeric targets (Section 14).
4. **Open Questions prioritization**: Split into **P0** (must answer before schema lock), **P1** (before Phase 3/5), and **P2** (non-blocking polish), each with a recommended default.

---

## Recommended Next Steps

1. **Review & sign off** on the P0 decisions in [PRD.md Section 16](../PRD.md#16-open-questions--decisions-needed) with Skill Wings Academy (especially Buyer role, Fee structure, QR fallback policy, Hosting/Razorpay compliance).
2. **Keep `PRD.md` as the single source of truth** going forward (archive or remove `PRD.txt` once approved).
3. **Set up Phase 0 repository hygiene & CI/CD** (per `1st setup with agent.txt`) before writing Phase 1 Next.js application code.
4. **Run database schema + RLS design** directly from [PRD.md Section 7](../PRD.md#7-data-architecture--security-model) using Supabase CLI migrations.
