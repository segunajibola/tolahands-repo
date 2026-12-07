# TolaHands Events

Website for TolaHands Events — event decoration and design, Lagos. Built with Next.js, TypeScript, Tailwind CSS and Supabase.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Pages

`/` home · `/about` · `/services` · `/gallery` · `/testimonials` · `/contact` (contact details + booking form) · `/submit-review` (customer review form) · `/admin` (team only).

## Configuration

Copy `.env.example` to `.env.local` and fill in:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: from Supabase → Project Settings → API. The service-role key is server-only; never give it a `NEXT_PUBLIC_` prefix.
- `NEXT_PUBLIC_SITE_URL`: the live address, e.g. `https://tolahands.com`.
- `PAYSTACK_*` / `FLUTTERWAVE_*`: not wired up yet. Current flow: booking request → business confirms scope → deposit payment link shared manually.

Without the Supabase variables the site still works, showing the built-in testimonials and photos from `lib/data.ts`; online reviews and the admin area are switched off.

## Supabase setup (once)

1. Create a Supabase project and put its keys in `.env.local`.
2. `npx supabase login`, then `npx supabase link --project-ref <ref>`.
3. `npm run db:push` creates the tables (reviews, gallery, bookings, site text), security policies, storage buckets and the existing testimonials (see `supabase/migrations`).
4. Supabase dashboard → Authentication → Sign In / Providers → turn **off** "Allow new users to sign up", so only accounts you create can sign in.
5. `npm run admin:create -- you@example.com` creates the admin account and prints a temporary password.
6. `npm run gallery:import` copies the current photos in `public/images` into the live gallery.
7. `npm run test:security` (with `npm run dev` running in another terminal) checks that visitors and non-admins can't change anything and that the review workflow works.

## Admin dashboard

Sign in at `/admin/login`.

- **Overview**: booking, review and gallery counts, latest booking requests and reviews, and the shareable review link (copy or share on WhatsApp).
- **Bookings**: requests from the Contact page form. Filter by status (new, contacted, confirmed, completed, cancelled), call or WhatsApp the customer in one tap, change status, keep private team notes, delete.
- **Calendar**: month view of booking requests on their event dates (colour-coded by status, cancelled ones left out), with an agenda list for phones and a "Confirmed only" filter. Each event opens its booking.
- **Reviews**: filter by pending / approved / rejected, read, approve, reject, edit, delete.
- **Gallery**: edit titles, captions and event categories; publish or hide; reorder; delete (also removes the stored file).
- **Upload Images**: several photos at once, resized in the browser and stored permanently in Supabase Storage.
- **Services & Pricing**: add, edit, reorder, hide or delete services (each with an optional "from" price), and edit the starting price, pricing note and deposit policy.
- **Contact Details**: phone numbers (up to 5), WhatsApp number, email, address and opening hours, updated everywhere on the site.
- **Content**: edit key text on the site.
- **Account**: change your password (checks the current one first, then signs out any other devices).

Security: every admin page and action checks the signed-in user on the server (`requireAdmin()` in [lib/auth.ts](lib/auth.ts)), and Postgres Row Level Security plus storage policies refuse writes from anyone not listed in `public.admins`. Customer reviews go through [app/api/reviews/route.ts](app/api/reviews/route.ts), which validates them and always saves them as `pending`. Booking requests go through [app/api/booking/route.ts](app/api/booking/route.ts); only admins can read them.

## Content

Services, prices and contact details are edited from the admin. [lib/data.ts](lib/data.ts) holds their original values (used until something is saved), plus business details, the team and other fallback content. Text editable from the admin is listed in [lib/content-fields.ts](lib/content-fields.ts). The hero and About photos are `public/images/event-01.jpg` and `event-02.jpg`; the hero video is `public/videos/hero.mp4`.

## Deploy on Vercel

In the Vercel project settings, set **Framework Preset** to **Next.js** (this repo uses a recent Next.js version whose zero-config deploy depends on that being set correctly — see AGENTS.md). Add every variable from `.env.local` under Settings → Environment Variables, then redeploy. Photos live in Supabase Storage, so they survive redeploys.
