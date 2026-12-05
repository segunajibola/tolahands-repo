-- =====================================================================
-- TolaHands — reviews, gallery, editable content and admin access
--
-- Security model
--   * Visitors (anon) can READ approved reviews, published gallery images,
--     categories and site content. They cannot write anything directly:
--     review submissions go through /api/reviews, which validates the input
--     and inserts with the service-role key on the server.
--   * Admins are the users listed in public.admins. public.is_admin() is
--     checked by every write policy below, so even a signed-in non-admin
--     session can change nothing.
--   * There is no way to become an admin from the website. Use
--     `npm run admin:create` (service-role key, run locally).
-- =====================================================================

-- ---------- Admins ----------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create policy "admins: read own row" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ---------- Shared trigger: updated_at ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- Event categories ----------
create table public.event_categories (
  id         smallint generated always as identity primary key,
  name       text not null unique check (char_length(name) between 2 and 60),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.event_categories enable row level security;

create policy "event_categories: public read" on public.event_categories
  for select using (true);
create policy "event_categories: admin write" on public.event_categories
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

insert into public.event_categories (name, sort_order) values
  ('Weddings', 1),
  ('Corporate Events', 2),
  ('Proposals', 3),
  ('Intimate Events', 4),
  ('Birthdays', 5),
  ('Other Celebrations', 6);

-- ---------- Gallery images ----------
create table public.gallery_images (
  id           uuid primary key default gen_random_uuid(),
  storage_path text not null unique check (char_length(storage_path) between 1 and 300),
  title        text check (title is null or char_length(title) <= 120),
  caption      text check (caption is null or char_length(caption) <= 500),
  category_id  smallint references public.event_categories (id) on delete set null,
  sort_order   integer not null default 0,
  is_published boolean not null default false,
  width        integer check (width is null or width > 0),
  height       integer check (height is null or height > 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index gallery_images_public_idx on public.gallery_images (is_published, sort_order, created_at desc);
create index gallery_images_category_idx on public.gallery_images (category_id);

create trigger gallery_images_updated_at
before update on public.gallery_images
for each row execute function public.set_updated_at();

alter table public.gallery_images enable row level security;

create policy "gallery_images: read published or admin" on public.gallery_images
  for select using (is_published or (select public.is_admin()));
create policy "gallery_images: admin insert" on public.gallery_images
  for insert to authenticated with check ((select public.is_admin()));
create policy "gallery_images: admin update" on public.gallery_images
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "gallery_images: admin delete" on public.gallery_images
  for delete to authenticated using ((select public.is_admin()));

-- ---------- Reviews ----------
create type public.review_status as enum ('pending', 'approved', 'rejected');

create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null check (char_length(full_name) between 2 and 80),
  event_type  text check (event_type is null or char_length(event_type) between 2 and 80),
  body        text not null check (char_length(body) between 10 and 2000),
  event_year  smallint not null check (event_year between 2015 and 2100),
  rating      smallint check (rating is null or rating between 1 and 5),
  photo_path  text check (photo_path is null or char_length(photo_path) <= 300),
  status      public.review_status not null default 'pending',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  reviewed_at timestamptz
);

create index reviews_public_idx on public.reviews (status, event_year desc, created_at desc);

/**
 * Before a review is written:
 *  - anything not inserted by an admin starts as 'pending', whatever the
 *    caller sent (so even a bug in the API can't auto-publish a review);
 *  - reviewed_at records when the status last left 'pending'.
 */
create or replace function public.prepare_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.status := 'pending';
    end if;
    new.reviewed_at := case when new.status = 'pending' then null else now() end;
  elsif new.status is distinct from old.status then
    new.reviewed_at := case when new.status = 'pending' then null else now() end;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger reviews_prepare
before insert or update on public.reviews
for each row execute function public.prepare_review();

alter table public.reviews enable row level security;

create policy "reviews: read approved or admin" on public.reviews
  for select using (status = 'approved' or (select public.is_admin()));
create policy "reviews: admin update" on public.reviews
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "reviews: admin delete" on public.reviews
  for delete to authenticated using ((select public.is_admin()));
-- No insert policy: visitors submit through /api/reviews (service role, validated).

-- Existing testimonials from the site, kept word for word and approved.
-- They are inserted by the migration role (not an admin session), so the
-- trigger makes them 'pending'; approve them straight after. The table is
-- brand new, so these are the only rows. created_at keeps their order
-- within each year (newest first).
insert into public.reviews (full_name, event_type, body, event_year, created_at) values
  ('Mabel', 'Wedding', 'Thanks for giving me the best decor on my wedding whilst working with my budget. You and your team over delivered on my wedding decoration. I''m short of words. ❤️❤️❤️', 2026, '2026-01-01'),
  ('Phirstlaidi', null, 'Exceptional brand.', 2025, '2025-01-06'),
  ('Adedolapo', 'Attendee, Jovib', E'I was mesmerized.\nI wish i was there to admire the beautiful skill in person.\nIn fact any ceremony there will be, successful even if enemies doesn''t want.', 2025, '2025-01-05'),
  ('Joelle Foods and Events', 'Event Planner, Jovib', 'Thank you so much. Hope you all got home in good time.Looking forward to working with you soonest.My regards to everyone.', 2025, '2025-01-04'),
  ('Asha Praiz', 'Chairperson, Planning Committee: Commonwealth Day', E'Hi, Tolani good morning\nThank you very much the decoration was amazing and the program was a success.', 2025, '2025-01-03'),
  ('Hezekiah', 'Ode', 'Your team did a good job on the budget. Unfortunately we delayed them for the backdrop.', 2025, '2025-01-02'),
  ('Anonymous', 'Ode', E'Keep up the good work. It''s nice,exact choice of color. Good customer relations most importantly. We stressed the team a little because we were trying to improvise for projector screen and they didn''t complain.\nKudos to them.', 2024, '2024-01-02'),
  ('Moses, Adekunle Sejiro (M.A.S)', null, E'Working with Tolani, one quickly sees her dynamic energy, creativity and quest to achieve success.\nThe decoration was classic and top-notch and at such it added more beauty and spice to the occasion. Your proficiency in decoration are really amazing.\nI am satisfied with your job and i sincerely appreciate your efforts.\nLadies and gentlemen, I have no reservations in passing a recommendation and review.\nWith Love 💚', 2024, '2024-01-01');

update public.reviews set status = 'approved';

-- ---------- Editable site content ----------
create table public.site_content (
  key        text primary key check (key ~ '^[a-z][a-z0-9_.]{1,60}$'),
  value      text not null check (char_length(value) <= 4000),
  updated_at timestamptz not null default now()
);

create trigger site_content_updated_at
before update on public.site_content
for each row execute function public.set_updated_at();

alter table public.site_content enable row level security;

create policy "site_content: public read" on public.site_content
  for select using (true);
create policy "site_content: admin write" on public.site_content
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------- Storage ----------
-- Both buckets are public-read by URL (photos are shown on the website), but
-- there is deliberately NO public select policy, so nobody can list the
-- buckets to find unpublished images. Object names are random UUIDs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('gallery', 'gallery', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('review-photos', 'review-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "gallery: admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'gallery' and (select public.is_admin()));
create policy "gallery: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'gallery' and (select public.is_admin()));
create policy "gallery: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'gallery' and (select public.is_admin()))
  with check (bucket_id = 'gallery' and (select public.is_admin()));
create policy "gallery: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'gallery' and (select public.is_admin()));

-- Review photos are uploaded by /api/reviews with the service role; admins
-- can view and delete them (e.g. when deleting a review).
create policy "review-photos: admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'review-photos' and (select public.is_admin()));
create policy "review-photos: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'review-photos' and (select public.is_admin()));
