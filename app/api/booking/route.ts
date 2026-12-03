import { Resend } from "resend";
import { cleanText } from "@/lib/validation";
import type { BookingFormData } from "@/types";

async function sendNotificationEmail(data: BookingFormData & { submittedAt: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.BOOKING_NOTIFICATION_EMAIL;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !to || !from) return false;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      subject: `New Booking Request: ${data.name} — ${data.eventType}`,
      text: [
        `Name: ${data.name}`,
        `Phone: ${data.phone}`,
        `Event type: ${data.eventType}`,
        `Event date: ${data.eventDate}`,
        data.eventTheme && `Event experience: ${data.eventTheme}`,
        `Guest size: ${data.guestSize}`,
        `Budget: ${data.budget}`,
        data.additionalInfo && `Additional information: ${data.additionalInfo}`,
        `Submitted: ${data.submittedAt}`,
      ]
        .filter(Boolean)
        .join("\n"),
    });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Booking notification email failed:", error);
    return false;
  }
}

const LIMITS: Record<keyof BookingFormData, number> = {
  name: 100,
  phone: 30,
  eventType: 60,
  eventDate: 20,
  eventTheme: 80,
  guestSize: 20,
  budget: 30,
  additionalInfo: 3000,
};

export async function POST(request: Request) {
  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "We couldn't read your request. Please try again." }, { status: 400 });
  }

  // Keep only known fields, as cleaned strings within sensible lengths.
  const data = Object.fromEntries(
    (Object.keys(LIMITS) as (keyof BookingFormData)[]).map((key) => [
      key,
      cleanText(raw?.[key], { multiline: key === "additionalInfo" }).slice(0, LIMITS[key]),
    ]),
  ) as unknown as BookingFormData;

  if (!data.name || !data.phone || !data.eventType || !data.eventDate) {
    return Response.json({ error: "Please fill in all required fields." }, { status: 400 });
  }

  const payload = { ...data, submittedAt: new Date().toISOString() };

  if (await sendNotificationEmail(payload)) {
    return Response.json({ ok: true });
  }

  return Response.json(
    { error: "Booking submission isn't configured yet. Please contact us directly via WhatsApp or phone." },
    { status: 500 },
  );
}
