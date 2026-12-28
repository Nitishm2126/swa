-- =============================================================================
-- Skill Wings Academy — Academy Settings & Staff Check-In Late Flag
-- =============================================================================

create table public.academy_settings (
  id smallint primary key default 1 check (id = 1),
  academy_name text not null default 'Skill Wings Academy',
  founder_signatory text not null default 'Abinaya',
  address_line1 text not null default 'Venkatapuram, Prithvi Pakkam',
  address_line2 text not null default 'Ambattur, Chennai, Tamil Nadu 600053',
  phone text not null default '+91 99764 61455',
  -- IST HH:MM cutoff for flagging late staff check-ins (editable by Admin)
  default_staff_cutoff_time text not null default '18:10'
    check (default_staff_cutoff_time ~ '^\d{2}:\d{2}$'),
  default_batch_timing text not null default '6:00 PM – 8:00 PM',
  receipt_footer_note text not null default 'Non-GST tuition fee receipt issued by Skill Wings Academy.',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create trigger trg_academy_settings_updated_at
  before update on public.academy_settings
  for each row execute function public.set_updated_at();

alter table public.academy_settings enable row level security;

create policy settings_auth_select on public.academy_settings
  for select using (auth.uid() is not null);

create policy settings_admin_all on public.academy_settings
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.academy_settings (id)
values (1)
on conflict (id) do nothing;

-- Flag late staff check-ins (check-in only, once per day)
alter table public.staff_attendance_records
  add column if not exists is_late boolean not null default false,
  add column if not exists minutes_late integer not null default 0 check (minutes_late >= 0);

-- Ensure one default active desk QR row exists for fresh setups
insert into public.staff_attendance_qr (label, hmac_secret, is_active, rotation_seconds)
select 'Main Academy Desk', encode(gen_random_bytes(32), 'hex'), true, 15
where not exists (select 1 from public.staff_attendance_qr where is_active = true);
