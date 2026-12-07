-- =====================================================================
-- TolaHands — services list (editable from Admin → Services & Pricing)
--
-- Contact details and package prices are stored as rows in site_content
-- (keys contact.* and pricing.*), so they need no new table.
-- =====================================================================

create table public.services (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 2 and 80),
  description text check (description is null or char_length(description) <= 300),
  price_from  text check (price_from is null or char_length(price_from) <= 40),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index services_public_idx on public.services (is_active, sort_order);

create trigger services_updated_at
before update on public.services
for each row execute function public.set_updated_at();

alter table public.services enable row level security;

create policy "services: read active or admin" on public.services
  for select using (is_active or (select public.is_admin()));
create policy "services: admin insert" on public.services
  for insert to authenticated with check ((select public.is_admin()));
create policy "services: admin update" on public.services
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "services: admin delete" on public.services
  for delete to authenticated using ((select public.is_admin()));

grant select on public.services to anon;
grant select, insert, update, delete on public.services to authenticated;
grant all on public.services to service_role;

-- The six services currently on the website.
insert into public.services (title, sort_order) values
  ('Wedding Decoration', 1),
  ('Corporate Events Decoration', 2),
  ('Proposal Set Up', 3),
  ('Intimate Events', 4),
  ('Birthdays', 5),
  ('Venue Sourcing', 6);
