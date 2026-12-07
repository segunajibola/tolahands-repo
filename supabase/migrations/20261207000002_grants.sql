-- =====================================================================
-- TolaHands — table privileges for the Data API roles
--
-- Newer Supabase projects don't expose new tables to anon/authenticated
-- automatically, so each grant is spelled out here. Grants decide WHICH
-- operations a role may attempt; Row Level Security (earlier migrations)
-- still decides which ROWS — e.g. authenticated users can only update reviews
-- if public.is_admin() is true.
-- =====================================================================

-- Visitors: read-only access to public content. No access to bookings or admins.
grant select on public.reviews, public.gallery_images, public.event_categories, public.site_content to anon;

-- Signed-in users (writes are limited to admins by RLS).
grant select on public.admins to authenticated;
grant select on public.event_categories to authenticated;
grant select, update, delete on public.reviews to authenticated;
grant select, insert, update, delete on public.gallery_images to authenticated;
grant select, insert, update, delete on public.site_content to authenticated;
grant select, update, delete on public.bookings to authenticated;

-- Trusted server code (review/booking submissions, setup scripts).
grant all on public.admins, public.reviews, public.gallery_images, public.event_categories,
  public.site_content, public.bookings to service_role;
grant usage, select on all sequences in schema public to service_role;
