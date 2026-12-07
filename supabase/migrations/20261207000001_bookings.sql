-- =====================================================================
-- TolaHands — booking requests from the /contact booking form
--
-- Visitors never touch this table directly: /api/booking validates the form
-- and inserts with the service-role key. Only admins can read, update or
-- delete bookings (customer names and phone numbers are private).
-- =====================================================================

create type public.booking_status as enum ('new', 'contacted', 'confirmed', 'completed', 'cancelled');

create table public.bookings (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 2 and 100),
  phone            text not null check (char_length(phone) between 7 and 30),
  event_type       text not null check (char_length(event_type) between 2 and 60),
  event_date       date not null,
  event_experience text check (event_experience is null or char_length(event_experience) <= 80),
  guest_size       text check (guest_size is null or char_length(guest_size) <= 20),
  budget           text check (budget is null or char_length(budget) <= 30),
  additional_info  text check (additional_info is null or char_length(additional_info) <= 3000),
  status           public.booking_status not null default 'new',
  admin_notes      text check (admin_notes is null or char_length(admin_notes) <= 2000),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index bookings_status_idx on public.bookings (status, created_at desc);
create index bookings_event_date_idx on public.bookings (event_date);

create trigger bookings_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

alter table public.bookings enable row level security;

create policy "bookings: admin read" on public.bookings
  for select to authenticated using ((select public.is_admin()));
create policy "bookings: admin update" on public.bookings
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "bookings: admin delete" on public.bookings
  for delete to authenticated using ((select public.is_admin()));
-- No insert policy and no anon access: submissions go through /api/booking.
