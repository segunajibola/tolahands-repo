-- =====================================================================
-- TolaHands — WhatsApp: booking alerts, manual follow-ups, seasonal offers
--
-- * bookings gain follow-up tracking (thank-you / anniversary are sent by
--   hand from Admin → Follow-ups via wa.me links, so they cost nothing),
--   the customer's offers opt-in, and the status of the automatic WhatsApp
--   alert sent to the team for each new booking.
-- * marketing_contacts: customers who agreed to receive offers on WhatsApp
--   (from the booking form checkbox, or added by an admin with consent).
-- * campaigns / campaign_messages: paid seasonal-offer broadcasts sent with
--   an approved WhatsApp template, and each message's delivery status.
--
-- Only admins can read or change any of this. The booking form and the
-- WhatsApp webhook write through trusted server code (service role).
-- =====================================================================

alter table public.bookings
  add column marketing_opt_in       boolean not null default false,
  add column thanked_at             timestamptz,
  add column anniversary_sent_year  integer check (anniversary_sent_year is null or anniversary_sent_year between 2000 and 2200),
  add column alert_sent_at          timestamptz,
  add column alert_error            text check (alert_error is null or char_length(alert_error) <= 500);

-- ---------------------------------------------------------------- Contacts

create table public.marketing_contacts (
  id            uuid primary key default gen_random_uuid(),
  -- International format, digits only (e.g. 2348128530694).
  phone         text not null unique check (phone ~ '^[1-9][0-9]{9,14}$'),
  name          text check (name is null or char_length(name) between 1 and 100),
  source        text not null default 'booking' check (source in ('booking', 'manual')),
  opted_out_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index marketing_contacts_active_idx on public.marketing_contacts (opted_out_at, created_at desc);

create trigger marketing_contacts_updated_at
before update on public.marketing_contacts
for each row execute function public.set_updated_at();

alter table public.marketing_contacts enable row level security;

create policy "marketing_contacts: admin read" on public.marketing_contacts
  for select to authenticated using ((select public.is_admin()));
create policy "marketing_contacts: admin insert" on public.marketing_contacts
  for insert to authenticated with check ((select public.is_admin()));
create policy "marketing_contacts: admin update" on public.marketing_contacts
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "marketing_contacts: admin delete" on public.marketing_contacts
  for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------- Campaigns

create table public.campaigns (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null check (char_length(name) between 2 and 100),
  template_name      text not null check (char_length(template_name) between 1 and 512),
  template_language  text not null check (char_length(template_language) between 2 and 15),
  status             text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  recipient_count    integer not null default 0 check (recipient_count >= 0),
  created_by         uuid references auth.users (id) on delete set null,
  created_at         timestamptz not null default now(),
  completed_at       timestamptz
);

create index campaigns_created_idx on public.campaigns (created_at desc);

create table public.campaign_messages (
  id             uuid primary key default gen_random_uuid(),
  campaign_id    uuid not null references public.campaigns (id) on delete cascade,
  contact_id     uuid references public.marketing_contacts (id) on delete set null,
  phone          text not null,
  wa_message_id  text unique,
  status         text not null check (status in ('accepted', 'sent', 'delivered', 'read', 'failed')),
  error          text check (error is null or char_length(error) <= 500),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index campaign_messages_campaign_idx on public.campaign_messages (campaign_id, status);

create trigger campaign_messages_updated_at
before update on public.campaign_messages
for each row execute function public.set_updated_at();

alter table public.campaigns enable row level security;
alter table public.campaign_messages enable row level security;

create policy "campaigns: admin read" on public.campaigns
  for select to authenticated using ((select public.is_admin()));
create policy "campaigns: admin insert" on public.campaigns
  for insert to authenticated with check ((select public.is_admin()));
create policy "campaigns: admin update" on public.campaigns
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "campaign_messages: admin read" on public.campaign_messages
  for select to authenticated using ((select public.is_admin()));
create policy "campaign_messages: admin insert" on public.campaign_messages
  for insert to authenticated with check ((select public.is_admin()));

-- ---------------------------------------------------------------- Grants

grant select, insert, update, delete on public.marketing_contacts to authenticated;
grant select, insert, update on public.campaigns to authenticated;
grant select, insert on public.campaign_messages to authenticated;
grant all on public.marketing_contacts, public.campaigns, public.campaign_messages to service_role;
-- No anon access to any of these tables.
