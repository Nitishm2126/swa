-- =============================================================================
-- Skill Wings Academy — Idempotent Seed Data (Cloudflare D1)
-- =============================================================================

INSERT OR IGNORE INTO academy_settings (
  id,
  academy_name,
  founder_signatory,
  address_line1,
  address_line2,
  phone,
  default_staff_cutoff_time,
  default_batch_timing,
  receipt_footer_note
) VALUES (
  1,
  'Skill Wings Academy',
  'Abinaya',
  'No. 4, Ambattur Main Road',
  'Ambattur, Chennai – 600053, Tamil Nadu',
  '+91 99764 61455',
  '18:10',
  '6:00 PM – 8:00 PM',
  'Non-GST Tuition Receipt — Fees once paid are non-refundable unless duplicate/technical error.'
);

INSERT OR IGNORE INTO academic_years (id, label, starts_on, ends_on, is_current) VALUES
  ('ay-2026-27', '2026-27', '2026-04-01', '2027-03-31', 1);

INSERT OR IGNORE INTO boards (id, code, name) VALUES
  ('board-matric', 'MATRIC', 'Tamil Nadu Matriculation'),
  ('board-cbse', 'CBSE', 'Central Board of Secondary Education');

INSERT OR IGNORE INTO subjects (id, code, name, is_active) VALUES
  ('sub-maths', 'MATHS', 'Mathematics', 1),
  ('sub-science', 'SCIENCE', 'Science', 1),
  ('sub-physics', 'PHYSICS', 'Physics', 1),
  ('sub-chemistry', 'CHEMISTRY', 'Chemistry', 1),
  ('sub-biology', 'BIOLOGY', 'Biology', 1),
  ('sub-cs', 'CS', 'Computer Science', 1),
  ('sub-english', 'ENGLISH', 'English', 1),
  ('sub-tamil', 'TAMIL', 'Tamil', 1),
  ('sub-social', 'SOCIAL', 'Social Science', 1);

INSERT OR IGNORE INTO material_categories (id, slug, name) VALUES
  ('cat-notes', 'notes', 'Study Notes'),
  ('cat-qbank', 'question-bank', 'Question Banks'),
  ('cat-model', 'model-papers', 'Model Papers'),
  ('cat-revision', 'revision-packs', 'Revision Packs');

INSERT OR IGNORE INTO staff_attendance_qr (id, label, hmac_secret, is_active, rotation_seconds) VALUES
  ('qr-desk-main', 'Main Academy Desk', 'replace-with-worker-secret-in-env', 1, 15);
