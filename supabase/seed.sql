-- =============================================================================
-- Skill Wings Academy — Starter Seed Data (PRD v2.2)
-- =============================================================================
-- Safe to re-run (idempotent). Contains NO real student/staff PII.
-- =============================================================================

insert into public.academic_years (label, starts_on, ends_on, is_current)
values ('2026-27', '2026-04-01', '2027-03-31', true)
on conflict (label) do nothing;

insert into public.boards (code, name)
values
  ('MATRIC', 'Tamil Nadu State Board (Matric)'),
  ('CBSE', 'CBSE')
on conflict (code) do nothing;

insert into public.subjects (code, name)
values
  ('MATH', 'Mathematics'),
  ('SCI', 'Science'),
  ('PHY', 'Physics'),
  ('CHEM', 'Chemistry'),
  ('BIO', 'Biology'),
  ('CS', 'Computer Science'),
  ('ENG', 'English'),
  ('SOC', 'Social Science'),
  ('TAM', 'Tamil')
on conflict (code) do nothing;

insert into public.material_categories (slug, name)
values
  ('formula-sheets', 'Formula & Revision Sheets'),
  ('question-banks', 'Chapter Question Banks'),
  ('model-papers', 'Board Model Papers'),
  ('notes', 'Structured Study Notes')
on conflict (slug) do nothing;
