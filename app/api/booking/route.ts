import { Resend } from "resend";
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
        data.eventTheme && `Event theme: ${data.eventTheme}`,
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

export async function POST(request: Request) {
  const data = (await request.json()) as BookingFormData;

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
