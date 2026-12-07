/**
 * POST /api/booking — booking requests from the form on /contact.
 *
 * Validates and cleans the fields, then saves the request to the `bookings`
 * table, where the team sees it under Admin → Bookings. After responding, it
 * sends the team a WhatsApp alert (if WhatsApp is set up) and, when the
 * customer ticked the offers box, adds them to the WhatsApp offers list.
 */
import { after } from "next/server";
import { publicEnv } from "@/lib/env";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { createServiceClient } from "@/lib/supabase/admin";
import { toWhatsAppNumber } from "@/lib/utils";
import { bookingSchema, cleanText, type BookingInput } from "@/lib/validation";
import { sendBookingAlert } from "@/lib/whatsapp";

const FIELDS = ["name", "phone", "eventType", "eventDate", "eventTheme", "guestSize", "budget", "additionalInfo"] as const;

async function saveBooking(data: BookingInput, offersOptIn: boolean) {
  if (!publicEnv.hasSupabase || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const { data: row, error } = await createServiceClient()
    .from("bookings")
    .insert({
      name: data.name,
      phone: data.phone,
      event_type: data.eventType,
      event_date: data.eventDate,
      event_experience: data.eventTheme || null,
      guest_size: data.guestSize || null,
      budget: data.budget || null,
      additional_info: data.additionalInfo || null,
      marketing_opt_in: offersOptIn,
    })
    .select("id")
    .single();
  if (error) {
    console.error("[booking] save failed:", error.message);
    return null;
  }
  return row.id;
}

/** Adds (or re-subscribes) the customer to the offers list. They ticked the box, so this is consent. */
async function subscribeToOffers(name: string, phone: string) {
  const intl = toWhatsAppNumber(phone);
  if (!/^[1-9]\d{9,14}$/.test(intl)) return;
  const { error } = await createServiceClient()
    .from("marketing_contacts")
    .upsert({ phone: intl, name, source: "booking", opted_out_at: null }, { onConflict: "phone" });
  if (error) console.error("[booking] couldn't add offers contact:", error.message);
}

export async function POST(request: Request) {
  if (rateLimited(`booking:${clientIp(request)}`, 5, 10 * 60 * 1000)) {
    return Response.json({ error: "Too many requests. Please try again in a few minutes." }, { status: 429 });
  }

  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "We couldn't read your request. Please try again." }, { status: 400 });
  }

  // Honeypot: real visitors never fill this hidden field. Pretend it worked.
  if (cleanText(raw?.website)) return Response.json({ ok: true });

  const cleaned = Object.fromEntries(
    FIELDS.map((key) => [key, cleanText(raw?.[key], { multiline: key === "additionalInfo" })]),
  );
  const parsed = bookingSchema.safeParse(cleaned);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return Response.json({ error: Object.values(fieldErrors)[0] ?? "Please fill in all required fields.", fieldErrors }, { status: 400 });
  }

  const offersOptIn = raw?.offersOptIn === true;
  const id = await saveBooking(parsed.data, offersOptIn);
  if (id) {
    const booking = parsed.data;
    after(async () => {
      if (offersOptIn) await subscribeToOffers(booking.name, booking.phone);
      await sendBookingAlert({
        id,
        name: booking.name,
        phone: booking.phone,
        eventType: booking.eventType,
        eventDate: booking.eventDate,
        guestSize: booking.guestSize,
        budget: booking.budget,
      });
    });
    return Response.json({ ok: true });
  }

  return Response.json(
    { error: "We couldn't send your booking request just now. Please contact us directly via WhatsApp or phone." },
    { status: 500 },
  );
}
