-- =============================================================================
-- Skill Wings Academy — Security Advisor Hardening
-- =============================================================================
-- 1. Lock search_path = '' on trigger helper functions.
-- 2. Revoke anonymous RPC execution on SECURITY DEFINER helper functions.

alter function public.set_updated_at() set search_path = '';
alter function public.prevent_audit_log_mutation() set search_path = '';
alter function public.prevent_receipt_tampering() set search_path = '';

revoke execute on function public.current_user_role() from anon, public;
revoke execute on function public.is_admin() from anon, public;
revoke execute on function public.is_staff_for_batch(uuid) from anon, public;
revoke execute on function public.is_staff_for_student(uuid) from anon, public;
revoke execute on function public.is_student_enrolled(uuid) from anon, public;
revoke execute on function public.next_receipt_number(text) from anon, public;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff_for_batch(uuid) to authenticated;
grant execute on function public.is_staff_for_student(uuid) to authenticated;
grant execute on function public.is_student_enrolled(uuid) to authenticated;
grant execute on function public.next_receipt_number(text) to authenticated;
