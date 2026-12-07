/**
 * WhatsApp Cloud API (Meta) — server only.
 *
 * Used for the two things that are worth paying for:
 *   1. an automatic alert to the team for every new booking (utility template)
 *   2. seasonal-offer broadcasts to customers who opted in (marketing templates)
 * Thank-you and anniversary messages are sent by hand via wa.me links and
 * never go through this file.
 *
 * Every message is an approved template, so it works whether or not the
 * recipient has messaged the business recently.
 */
import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import { toWhatsAppNumber } from "@/lib/utils";
import { analyseTemplate, paramText, type SendComponent, type TemplateInfo, type WaTemplate } from "@/lib/whatsapp-templates";

const env = {
  get token() {
    return process.env.WHATSAPP_ACCESS_TOKEN ?? "";
  },
  get phoneNumberId() {
    return process.env.WHATSAPP_PHONE_NUMBER_ID ?? "";
  },
  get businessAccountId() {
    return process.env.WHATSAPP_BUSINESS_ACCOUNT_ID ?? "";
  },
  get version() {
    return process.env.WHATSAPP_GRAPH_VERSION || "v23.0";
  },
  get bookingTemplate() {
    return process.env.WHATSAPP_BOOKING_TEMPLATE || "new_booking_alert";
  },
  get templateLanguage() {
    return process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en";
  },
};

const INTL_NUMBER = /^[1-9]\d{9,14}$/;

/** Team numbers that receive booking alerts (WHATSAPP_ALERT_TO, comma-separated). */
export function alertRecipients() {
  const list = (process.env.WHATSAPP_ALERT_TO ?? "")
    .split(/[,;\s]+/)
    .map((value) => toWhatsAppNumber(value))
    .filter((value) => INTL_NUMBER.test(value));
  return [...new Set(list)];
}

export function whatsappStatus() {
  const missing = [
    ["WHATSAPP_ACCESS_TOKEN", env.token],
    ["WHATSAPP_PHONE_NUMBER_ID", env.phoneNumberId],
    ["WHATSAPP_BUSINESS_ACCOUNT_ID", env.businessAccountId],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);
  const recipients = alertRecipients();
  return {
    canSend: Boolean(env.token && env.phoneNumberId),
    canListTemplates: Boolean(env.token && env.businessAccountId),
    missing: recipients.length ? missing : [...missing, "WHATSAPP_ALERT_TO"],
    alertRecipients: recipients,
    bookingTemplate: env.bookingTemplate,
    templateLanguage: env.templateLanguage,
    webhookReady: Boolean(process.env.WHATSAPP_APP_SECRET && process.env.WHATSAPP_VERIFY_TOKEN),
  };
}

type GraphError = { error?: { message?: string; code?: number; error_data?: { details?: string } } };

function graphErrorMessage(body: GraphError, status: number) {
  const err = body.error;
  const text = [err?.code ? `(#${err.code})` : "", err?.error_data?.details || err?.message || `HTTP ${status}`].filter(Boolean).join(" ");
  return text.slice(0, 480);
}

async function graph<T>(path: string, init?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const response = await fetch(`https://graph.facebook.com/${env.version}/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${env.token}`, "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await response.json().catch(() => ({}))) as T & GraphError;
    if (!response.ok) return { ok: false, error: graphErrorMessage(body, response.status) };
    return { ok: true, data: body };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message.slice(0, 480) : "Network error" };
  }
}

export type SendResult = { ok: true; id: string } | { ok: false; error: string };

/** Sends one approved template message. `to` is an international number, digits only. */
export async function sendTemplate(to: string, name: string, language: string, components: SendComponent[]): Promise<SendResult> {
  if (!env.token || !env.phoneNumberId) return { ok: false, error: "WhatsApp is not set up (missing access token or phone number ID)." };
  if (!INTL_NUMBER.test(to)) return { ok: false, error: "Invalid phone number." };
  const result = await graph<{ messages?: { id: string }[] }>(`${env.phoneNumberId}/messages`, {
    method: "POST",
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "template",
      template: { name, language: { code: language }, ...(components.length ? { components } : {}) },
    }),
  });
  if (!result.ok) return result;
  const id = result.data.messages?.[0]?.id;
  return id ? { ok: true, id } : { ok: false, error: "WhatsApp did not return a message ID." };
}

/** Approved marketing templates from the WhatsApp Business Account, ready for the campaign form. */
export async function listMarketingTemplates(): Promise<{ templates: TemplateInfo[]; error: string | null }> {
  if (!env.token || !env.businessAccountId) return { templates: [], error: null };
  const templates: WaTemplate[] = [];
  let path: string | null =
    `${env.businessAccountId}/message_templates?fields=name,language,status,category,parameter_format,components&status=APPROVED&limit=100`;
  for (let page = 0; path && page < 5; page++) {
    const result: Awaited<ReturnType<typeof graph<{ data: WaTemplate[]; paging?: { next?: string } }>>> = await graph(path);
    if (!result.ok) return { templates: [], error: result.error };
    templates.push(...result.data.data);
    const next: string | undefined = result.data.paging?.next;
    path = next ? next.replace(/^https:\/\/graph\.facebook\.com\/v[\d.]+\//, "") : null;
  }
  const marketing = templates.filter((t) => t.status === "APPROVED" && t.category === "MARKETING");
  return { templates: marketing.map(analyseTemplate).sort((a, b) => a.name.localeCompare(b.name)), error: null };
}

/** Finds one approved marketing template by name + language (re-checked before every send). */
export async function findMarketingTemplate(name: string, language: string) {
  const { templates, error } = await listMarketingTemplates();
  if (error) return { template: null, error };
  return { template: templates.find((t) => t.name === name && t.language === language) ?? null, error: null };
}

// ---------------------------------------------------------------- Booking alerts

export type BookingAlert = {
  id: string;
  name: string;
  phone: string;
  eventType: string;
  eventDate: string;
  guestSize: string;
  budget: string;
};

const alertDate = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * Sends the "new booking" template to every team number and records the
 * outcome on the booking (shown in Admin → Bookings). Never throws.
 *
 * The template body must have exactly six variables, in this order:
 *   {{1}} name  {{2}} phone  {{3}} event type  {{4}} event date  {{5}} guests  {{6}} budget
 */
export async function sendBookingAlert(booking: BookingAlert) {
  const recipients = alertRecipients();
  if (!env.token || !env.phoneNumberId || recipients.length === 0) return; // Not set up yet: nothing to record.

  const values = [
    booking.name,
    booking.phone,
    booking.eventType,
    alertDate.format(new Date(`${booking.eventDate}T00:00:00Z`)),
    booking.guestSize || "Not given",
    booking.budget || "Not given",
  ];
  const components: SendComponent[] = [{ type: "body", parameters: values.map((value) => ({ type: "text", text: paramText(value, 200) })) }];

  const results = await Promise.all(recipients.map((to) => sendTemplate(to, env.bookingTemplate, env.templateLanguage, components)));
  const errors = results.flatMap((result, i) => (result.ok ? [] : [`${recipients[i]}: ${result.error}`]));
  const anySent = results.some((result) => result.ok);
  if (errors.length) console.error("[whatsapp] booking alert failed:", errors.join(" | "));

  try {
    await createServiceClient()
      .from("bookings")
      .update({ alert_sent_at: anySent ? new Date().toISOString() : null, alert_error: errors.length ? errors.join(" | ").slice(0, 500) : null })
      .eq("id", booking.id);
  } catch (error) {
    console.error("[whatsapp] couldn't record alert result:", error);
  }
}
