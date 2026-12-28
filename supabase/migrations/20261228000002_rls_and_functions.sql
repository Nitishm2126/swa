-- =============================================================================
-- Skill Wings Academy — Row-Level Security, Safe Views & Atomic DB Functions
-- =============================================================================

-- -----------------------------------------------------------------------------
-- SECURITY DEFINER role & scope helpers (explicit empty search_path)
-- -----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and p.status = 'ACTIVE'
  limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'ADMIN', false);
$$;

create or replace function public.is_staff_for_batch(target_batch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_assignments sa
    where sa.staff_id = auth.uid()
      and sa.batch_id = target_batch_id
      and sa.assigned_until is null
  );
$$;

create or replace function public.is_staff_for_student(target_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.batch_enrollments be
    join public.staff_assignments sa
      on sa.batch_id = be.batch_id
     and sa.assigned_until is null
    where be.student_id = target_student_id
      and be.left_at is null
      and sa.staff_id = auth.uid()
  );
$$;

create or replace function public.is_student_enrolled(target_batch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.batch_enrollments be
    where be.student_id = auth.uid()
      and be.batch_id = target_batch_id
      and be.left_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- Atomic gap-free Indian FY receipt numbering (e.g. 'SWA/2026-27/0001')
-- -----------------------------------------------------------------------------
create or replace function public.next_receipt_number(target_fy_label text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_num integer;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can issue receipt numbers';
  end if;

  insert into public.receipt_sequences (fy_label, last_number)
  values (target_fy_label, 1)
  on conflict (fy_label)
  do update set last_number = public.receipt_sequences.last_number + 1
  returning last_number into next_num;

  return format('SWA/%s/%s', target_fy_label, lpad(next_num::text, 4, '0'));
end;
$$;

-- -----------------------------------------------------------------------------
-- Append-only guard for audit_logs
-- -----------------------------------------------------------------------------
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only';
end;
$$;

create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- -----------------------------------------------------------------------------
-- Immutable snapshot guard for receipts (only void_* fields may be set once)
-- -----------------------------------------------------------------------------
create or replace function public.prevent_receipt_tampering()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Receipts cannot be deleted; void instead';
  end if;

  if new.receipt_number <> old.receipt_number
     or new.snapshot_json <> old.snapshot_json
     or new.fee_payment_id <> old.fee_payment_id
     or new.student_id <> old.student_id
     or old.voided_at is not null then
    raise exception 'Receipt snapshot is immutable';
  end if;

  return new;
end;
$$;

create trigger trg_receipts_immutable
  before update or delete on public.receipts
  for each row execute function public.prevent_receipt_tampering();

-- -----------------------------------------------------------------------------
-- Safe student quiz options view (never exposes is_correct before reveal policy)
-- -----------------------------------------------------------------------------
create or replace view public.quiz_options_student
with (security_invoker = true)
as
  select id, question_id, label, position
  from public.quiz_options;

-- -----------------------------------------------------------------------------
-- Enable RLS on ALL public tables (default-deny)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.consent_records enable row level security;
alter table public.academic_years enable row level security;
alter table public.boards enable row level security;
alter table public.subjects enable row level security;
alter table public.batches enable row level security;
alter table public.batch_subjects enable row level security;
alter table public.students enable row level security;
alter table public.staff enable row level security;
alter table public.batch_enrollments enable row level security;
alter table public.staff_assignments enable row level security;
alter table public.sessions enable row level security;
alter table public.progress_updates enable row level security;
alter table public.staff_attendance_qr enable row level security;
alter table public.staff_attendance_records enable row level security;
alter table public.attendance_records enable row level security;
alter table public.examinations enable row level security;
alter table public.student_marks enable row level security;
alter table public.mark_verifications enable row level security;
alter table public.mark_correction_requests enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_assignments enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_options enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_responses enable row level security;
alter table public.material_categories enable row level security;
alter table public.materials enable row level security;
alter table public.material_packages enable row level security;
alter table public.package_materials enable row level security;
alter table public.payment_orders enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.refunds enable row level security;
alter table public.material_entitlements enable row level security;
alter table public.material_views enable row level security;
alter table public.fee_records enable row level security;
alter table public.fee_payments enable row level security;
alter table public.receipt_sequences enable row level security;
alter table public.receipts enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_reads enable row level security;
alter table public.enquiries enable row level security;
alter table public.audit_logs enable row level security;

-- -----------------------------------------------------------------------------
-- Policies: Profiles & Consent
-- -----------------------------------------------------------------------------
create policy profiles_admin_all on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

create policy profiles_self_select on public.profiles
  for select using (id = auth.uid());

create policy profiles_staff_assigned_select on public.profiles
  for select using (public.current_user_role() = 'STAFF' and public.is_staff_for_student(id));

create policy consent_admin_all on public.consent_records
  for all using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- Policies: Public Catalog & Academic Reference
-- -----------------------------------------------------------------------------
create policy boards_public_select on public.boards for select using (true);
create policy boards_admin_write on public.boards for all using (public.is_admin()) with check (public.is_admin());

create policy subjects_public_select on public.subjects for select using (true);
create policy subjects_admin_write on public.subjects for all using (public.is_admin()) with check (public.is_admin());

create policy academic_years_auth_select on public.academic_years for select using (auth.uid() is not null);
create policy academic_years_admin_write on public.academic_years for all using (public.is_admin()) with check (public.is_admin());

create policy batches_admin_all on public.batches for all using (public.is_admin()) with check (public.is_admin());
create policy batches_staff_select on public.batches for select using (public.is_staff_for_batch(id));
create policy batches_student_select on public.batches for select using (public.is_student_enrolled(id));

create policy batch_subjects_admin_all on public.batch_subjects for all using (public.is_admin()) with check (public.is_admin());
create policy batch_subjects_auth_select on public.batch_subjects for select using (auth.uid() is not null);

-- -----------------------------------------------------------------------------
-- Policies: Students, Staff, Enrollments & Assignments
-- -----------------------------------------------------------------------------
create policy students_admin_all on public.students for all using (public.is_admin()) with check (public.is_admin());
create policy students_self_select on public.students for select using (profile_id = auth.uid());
create policy students_staff_assigned_select on public.students
  for select using (public.current_user_role() = 'STAFF' and public.is_staff_for_student(profile_id));

create policy staff_admin_all on public.staff for all using (public.is_admin()) with check (public.is_admin());
create policy staff_self_select on public.staff for select using (profile_id = auth.uid());

create policy enrollments_admin_all on public.batch_enrollments for all using (public.is_admin()) with check (public.is_admin());
create policy enrollments_self_select on public.batch_enrollments for select using (student_id = auth.uid());
create policy enrollments_staff_select on public.batch_enrollments for select using (public.is_staff_for_batch(batch_id));

create policy assignments_admin_all on public.staff_assignments for all using (public.is_admin()) with check (public.is_admin());
create policy assignments_self_select on public.staff_assignments for select using (staff_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Policies: Sessions, Progress & Attendance
-- -----------------------------------------------------------------------------
create policy sessions_admin_all on public.sessions for all using (public.is_admin()) with check (public.is_admin());
create policy sessions_staff_select on public.sessions for select using (public.is_staff_for_batch(batch_id));
create policy sessions_student_select on public.sessions for select using (public.is_student_enrolled(batch_id));

create policy progress_admin_all on public.progress_updates for all using (public.is_admin()) with check (public.is_admin());
create policy progress_staff_rw on public.progress_updates
  for all using (public.is_staff_for_batch(batch_id)) with check (public.is_staff_for_batch(batch_id));

create policy staff_qr_admin_all on public.staff_attendance_qr for all using (public.is_admin()) with check (public.is_admin());

create policy staff_att_admin_all on public.staff_attendance_records for all using (public.is_admin()) with check (public.is_admin());
create policy staff_att_self_select on public.staff_attendance_records for select using (staff_id = auth.uid());

create policy attendance_admin_all on public.attendance_records for all using (public.is_admin()) with check (public.is_admin());
create policy attendance_staff_rw on public.attendance_records
  for all using (public.is_staff_for_batch(batch_id)) with check (public.is_staff_for_batch(batch_id));
create policy attendance_student_select on public.attendance_records for select using (student_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Policies: Exams & Marks
-- -----------------------------------------------------------------------------
create policy exams_admin_all on public.examinations for all using (public.is_admin()) with check (public.is_admin());
create policy exams_staff_rw on public.examinations
  for all using (batch_id is not null and public.is_staff_for_batch(batch_id))
  with check (batch_id is not null and public.is_staff_for_batch(batch_id));
create policy exams_student_select on public.examinations
  for select using (is_published = true and batch_id is not null and public.is_student_enrolled(batch_id));

create policy marks_admin_all on public.student_marks for all using (public.is_admin()) with check (public.is_admin());
create policy marks_staff_rw on public.student_marks
  for all using (public.is_staff_for_student(student_id))
  with check (public.is_staff_for_student(student_id));
create policy marks_student_select on public.student_marks for select using (student_id = auth.uid());
create policy marks_student_insert_school on public.student_marks
  for insert with check (student_id = auth.uid() and origin = 'SCHOOL' and verification_status = 'PENDING');

create policy mark_verifications_admin_all on public.mark_verifications for all using (public.is_admin()) with check (public.is_admin());
create policy mark_verifications_staff_insert on public.mark_verifications
  for insert with check (public.current_user_role() = 'STAFF' and reviewer_id = auth.uid());

create policy correction_admin_all on public.mark_correction_requests for all using (public.is_admin()) with check (public.is_admin());
create policy correction_student_select on public.mark_correction_requests for select using (student_id = auth.uid());
create policy correction_student_insert on public.mark_correction_requests for insert with check (student_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Policies: Quizzes (quiz_options restricted to Admin/Staff; students use server route)
-- -----------------------------------------------------------------------------
create policy quizzes_admin_all on public.quizzes for all using (public.is_admin()) with check (public.is_admin());
create policy quizzes_staff_own on public.quizzes
  for all using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy quizzes_student_select on public.quizzes
  for select using (
    status = 'PUBLISHED'
    and exists (
      select 1 from public.quiz_assignments qa
      where qa.quiz_id = quizzes.id and public.is_student_enrolled(qa.batch_id)
    )
  );

create policy quiz_assign_admin_all on public.quiz_assignments for all using (public.is_admin()) with check (public.is_admin());
create policy quiz_assign_staff_rw on public.quiz_assignments
  for all using (public.is_staff_for_batch(batch_id)) with check (public.is_staff_for_batch(batch_id));
create policy quiz_assign_student_select on public.quiz_assignments
  for select using (public.is_student_enrolled(batch_id));

create policy quiz_q_admin_all on public.quiz_questions for all using (public.is_admin()) with check (public.is_admin());
create policy quiz_q_staff_rw on public.quiz_questions
  for all using (exists (select 1 from public.quizzes q where q.id = quiz_id and q.created_by = auth.uid()))
  with check (exists (select 1 from public.quizzes q where q.id = quiz_id and q.created_by = auth.uid()));

create policy quiz_opt_admin_all on public.quiz_options for all using (public.is_admin()) with check (public.is_admin());
create policy quiz_opt_staff_rw on public.quiz_options
  for all using (
    exists (
      select 1 from public.quiz_questions qq
      join public.quizzes q on q.id = qq.quiz_id
      where qq.id = question_id and q.created_by = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.quiz_questions qq
      join public.quizzes q on q.id = qq.quiz_id
      where qq.id = question_id and q.created_by = auth.uid()
    )
  );

create policy quiz_attempts_admin_all on public.quiz_attempts for all using (public.is_admin()) with check (public.is_admin());
create policy quiz_attempts_student_self on public.quiz_attempts for select using (student_id = auth.uid());

create policy quiz_resp_admin_all on public.quiz_responses for all using (public.is_admin()) with check (public.is_admin());
create policy quiz_resp_student_self on public.quiz_responses
  for select using (exists (select 1 from public.quiz_attempts a where a.id = attempt_id and a.student_id = auth.uid()));

-- -----------------------------------------------------------------------------
-- Policies: E-Materials, Entitlements & Commerce
-- -----------------------------------------------------------------------------
create policy mat_cat_public_select on public.material_categories for select using (true);
create policy mat_cat_admin_all on public.material_categories for all using (public.is_admin()) with check (public.is_admin());

create policy materials_public_published on public.materials
  for select using (is_published = true and is_archived = false);
create policy materials_admin_all on public.materials for all using (public.is_admin()) with check (public.is_admin());

create policy packages_public_published on public.material_packages
  for select using (is_published = true);
create policy packages_admin_all on public.material_packages for all using (public.is_admin()) with check (public.is_admin());

create policy pkg_mat_public_select on public.package_materials for select using (true);
create policy pkg_mat_admin_all on public.package_materials for all using (public.is_admin()) with check (public.is_admin());

create policy orders_admin_all on public.payment_orders for all using (public.is_admin()) with check (public.is_admin());
create policy orders_self_select on public.payment_orders for select using (profile_id = auth.uid());

create policy tx_admin_all on public.payment_transactions for all using (public.is_admin()) with check (public.is_admin());
create policy refunds_admin_all on public.refunds for all using (public.is_admin()) with check (public.is_admin());

create policy entitlements_admin_all on public.material_entitlements for all using (public.is_admin()) with check (public.is_admin());
create policy entitlements_self_select on public.material_entitlements for select using (profile_id = auth.uid());

create policy mat_views_admin_all on public.material_views for select using (public.is_admin());

-- -----------------------------------------------------------------------------
-- Policies: Fees, Payments & Receipts
-- -----------------------------------------------------------------------------
create policy fees_admin_all on public.fee_records for all using (public.is_admin()) with check (public.is_admin());
create policy fees_student_select on public.fee_records for select using (student_id = auth.uid());

create policy fee_pay_admin_all on public.fee_payments for all using (public.is_admin()) with check (public.is_admin());
create policy fee_pay_student_select on public.fee_payments for select using (student_id = auth.uid());

create policy receipt_seq_admin_all on public.receipt_sequences for all using (public.is_admin()) with check (public.is_admin());

create policy receipts_admin_all on public.receipts for all using (public.is_admin()) with check (public.is_admin());
create policy receipts_student_select on public.receipts for select using (student_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Policies: Announcements, Enquiries & Audit Logs
-- -----------------------------------------------------------------------------
create policy ann_admin_all on public.announcements for all using (public.is_admin()) with check (public.is_admin());
create policy ann_visible_select on public.announcements
  for select using (
    auth.uid() is not null
    and (audience_role is null or audience_role = public.current_user_role())
    and (
      batch_id is null
      or public.is_staff_for_batch(batch_id)
      or public.is_student_enrolled(batch_id)
    )
  );

create policy ann_reads_self on public.announcement_reads
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy enquiries_admin_all on public.enquiries for all using (public.is_admin()) with check (public.is_admin());
create policy enquiries_public_insert on public.enquiries for insert with check (true);

create policy audit_admin_select on public.audit_logs for select using (public.is_admin());

-- -----------------------------------------------------------------------------
-- Private Storage Buckets (ZERO public URLs)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('materials', 'materials', false),
  ('school-mark-proofs', 'school-mark-proofs', false)
on conflict (id) do nothing;

create policy storage_materials_admin_all on storage.objects
  for all using (bucket_id = 'materials' and public.is_admin())
  with check (bucket_id = 'materials' and public.is_admin());

create policy storage_proofs_admin_all on storage.objects
  for all using (bucket_id = 'school-mark-proofs' and public.is_admin())
  with check (bucket_id = 'school-mark-proofs' and public.is_admin());
