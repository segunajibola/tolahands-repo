"use server";

/**
 * WhatsApp offers (paid): the opted-in contact list and seasonal campaigns.
 * Messages go out through the WhatsApp Cloud API using templates approved
 * by Meta in the "Marketing" category.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toWhatsAppNumber } from "@/lib/utils";
import { cleanText, isValidPhone } from "@/lib/validation";
import { alertRecipients, findMarketingTemplate, sendTemplate, whatsappStatus } from "@/lib/whatsapp";
import { buildComponents, type TemplateInfo, type VariableValue } from "@/lib/whatsapp-templates";

export type OffersResult = { ok: boolean; message: string; fieldErrors?: Record<string, string> };

const uuid = z.uuid();
const INTL_NUMBER = /^[1-9]\d{9,14}$/;
/** A safety cap per campaign; Meta also limits new numbers to ~250 customers a day. */
const MAX_RECIPIENTS = 2000;
const CONCURRENCY = 8;

const fail = (message: string, fieldErrors?: Record<string, string>): OffersResult => ({ ok: false, message, fieldErrors });

function dbFail(tag: string, error: { message: string }): OffersResult {
  console.error(`[offers] ${tag}:`, error.message);
  return fail("Something went wrong. Please try again.");
}

function refresh() {
  revalidatePath("/admin/offers", "layout");
}

// ---------------------------------------------------------------- Contacts

export async function addContact(formData: FormData): Promise<OffersResult> {
  await requireAdmin();
  const name = cleanText(formData.get("name")).slice(0, 100);
  const phone = cleanText(formData.get("phone"));
  const fieldErrors: Record<string, string> = {};
  if (!isValidPhone(phone)) fieldErrors.phone = "Enter a valid WhatsApp number, e.g. 08128530694.";
  if (formData.get("consent") !== "on") fieldErrors.consent = "Only add customers who agreed to receive offers.";
  const intl = toWhatsAppNumber(phone);
  if (!fieldErrors.phone && !INTL_NUMBER.test(intl)) fieldErrors.phone = "Enter a valid WhatsApp number, e.g. 08128530694.";
  if (Object.keys(fieldErrors).length) return fail("Please check the highlighted fields.", fieldErrors);

  const supabase = await createClient();
  const { data: existing } = await supabase.from("marketing_contacts").select("id, opted_out_at").eq("phone", intl).maybeSingle();
  const { error } = await supabase
    .from("marketing_contacts")
    .upsert({ phone: intl, name: name || null, source: "manual", opted_out_at: null }, { onConflict: "phone" });
  if (error) return dbFail("addContact", error);
  refresh();
  if (existing?.opted_out_at) return { ok: true, message: "This customer was unsubscribed and is now back on the list." };
  return { ok: true, message: existing ? "This number was already on the list; details updated." : "Contact added to the offers list." };
}

export async function setContactSubscribed(id: string, subscribed: boolean): Promise<OffersResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success || typeof subscribed !== "boolean") return fail("Invalid request.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("marketing_contacts")
    .update({ opted_out_at: subscribed ? null : new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return dbFail("setContactSubscribed", error);
  if (!data.length) return fail("That contact no longer exists.");
  refresh();
  return { ok: true, message: subscribed ? "Contact re-subscribed." : "Contact unsubscribed. They won't receive offers." };
}

export async function deleteContact(id: string): Promise<OffersResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("marketing_contacts").delete().eq("id", id).select("id");
  if (error) return dbFail("deleteContact", error);
  if (!data.length) return fail("That contact no longer exists.");
  refresh();
  return { ok: true, message: "Contact deleted." };
}

// ---------------------------------------------------------------- Campaigns

type CampaignInput = { name: string; template: TemplateInfo; values: VariableValue[]; headerImage?: string };

/** Validates the campaign form and re-checks the template with Meta. */
async function readCampaignForm(formData: FormData): Promise<{ input: CampaignInput } | { error: OffersResult }> {
  const status = whatsappStatus();
  if (!status.canSend || !status.canListTemplates) return { error: fail("WhatsApp isn't set up yet. See the setup steps on this page.") };

  const name = cleanText(formData.get("name"));
  const [templateName, language] = cleanText(formData.get("template")).split("::");
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 100) fieldErrors.name = "Give the campaign a name (2–100 characters), e.g. Christmas 2026.";
  if (!templateName || !language) fieldErrors.template = "Choose an approved template.";
  if (Object.keys(fieldErrors).length) return { error: fail("Please check the highlighted fields.", fieldErrors) };

  const { template, error } = await findMarketingTemplate(templateName, language);
  if (error) return { error: fail(`Couldn't reach WhatsApp: ${error}`) };
  if (!template) return { error: fail("That template isn't approved for marketing (or was deleted). Refresh the page and choose again.", { template: "Choose an approved template." }) };
  if (template.unsupported) return { error: fail(`This template can't be sent from here: ${template.unsupported}`) };

  const values: VariableValue[] = template.variables.map((_, index) => {
    if (formData.get(`source_${index}`) === "text") return { source: "text", text: cleanText(formData.get(`text_${index}`)).slice(0, 300) };
    return { source: "first_name" };
  });
  values.forEach((value, index) => {
    if (value.source === "text" && !value.text) fieldErrors[`text_${index}`] = "Enter the text for this variable.";
  });

  let headerImage: string | undefined;
  if (template.headerImage) {
    headerImage = cleanText(formData.get("headerImage"));
    if (!z.url({ protocol: /^https$/ }).safeParse(headerImage).success) fieldErrors.headerImage = "Paste an image link starting with https://";
  }
  if (Object.keys(fieldErrors).length) return { error: fail("Please check the highlighted fields.", fieldErrors) };
  return { input: { name, template, values, headerImage } };
}

export async function sendTestOffer(formData: FormData): Promise<OffersResult> {
  await requireAdmin();
  const read = await readCampaignForm(formData);
  if ("error" in read) return read.error;
  const recipients = alertRecipients();
  if (!recipients.length) return fail("Add your own number to WHATSAPP_ALERT_TO to receive test messages.");

  const { template, values, headerImage } = read.input;
  const components = buildComponents(template, values, "Tola", headerImage);
  const results = await Promise.all(recipients.map((to) => sendTemplate(to, template.name, template.language, components)));
  const failedResult = results.find((result) => !result.ok);
  if (failedResult && !failedResult.ok) return fail(`Test failed: ${failedResult.error}`);
  return { ok: true, message: `Test sent to ${recipients.length === 1 ? "your number" : `${recipients.length} team numbers`}. Check WhatsApp.` };
}

export async function sendOffer(formData: FormData): Promise<OffersResult> {
  const admin = await requireAdmin();
  const read = await readCampaignForm(formData);
  if ("error" in read) return read.error;
  const { name, template, values, headerImage } = read.input;
  const supabase = await createClient();

  // Guard against double-clicks / two tabs: one campaign at a time.
  const { data: running } = await supabase
    .from("campaigns")
    .select("id")
    .eq("status", "sending")
    .gte("created_at", new Date(Date.now() - 15 * 60_000).toISOString())
    .limit(1);
  if (running?.length) return fail("Another campaign is still sending. Wait for it to finish, then try again.");

  const { data: contacts, error: contactsError } = await supabase
    .from("marketing_contacts")
    .select("id, phone, name")
    .is("opted_out_at", null)
    .order("created_at", { ascending: true })
    .limit(MAX_RECIPIENTS + 1);
  if (contactsError) return dbFail("sendOffer contacts", contactsError);
  if (!contacts.length) return fail("There's nobody on the offers list yet.");
  if (contacts.length > MAX_RECIPIENTS) return fail(`The list has more than ${MAX_RECIPIENTS} contacts; ask your developer to raise the limit.`);

  const { data: campaign, error: campaignError } = await supabase
    .from("campaigns")
    .insert({ name, template_name: template.name, template_language: template.language, recipient_count: contacts.length, created_by: admin.id })
    .select("id")
    .single();
  if (campaignError) return dbFail("sendOffer campaign", campaignError);

  // Send with limited concurrency (well under Meta's 80 messages/second). Each
  // result is saved straight away so the webhook's delivery updates find it.
  const campaignId = campaign.id;
  const queue = [...contacts];
  const rows: { status: "accepted" | "failed"; error: string | null }[] = [];
  async function worker() {
    for (let contact = queue.shift(); contact; contact = queue.shift()) {
      const result = await sendTemplate(contact.phone, template.name, template.language, buildComponents(template, values, contact.name, headerImage));
      const row = {
        campaign_id: campaignId,
        contact_id: contact.id,
        phone: contact.phone,
        wa_message_id: result.ok ? result.id : null,
        status: result.ok ? ("accepted" as const) : ("failed" as const),
        error: result.ok ? null : result.error,
      };
      rows.push(row);
      const { error } = await supabase.from("campaign_messages").insert(row);
      if (error) console.error("[offers] couldn't save message result:", error.message);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, contacts.length) }, worker));

  const accepted = rows.filter((row) => row.status === "accepted").length;
  await supabase
    .from("campaigns")
    .update({ status: accepted ? "sent" : "failed", completed_at: new Date().toISOString() })
    .eq("id", campaign.id);
  refresh();

  if (!accepted) return fail(`No messages were sent. WhatsApp said: ${rows[0]?.error ?? "unknown error"}`);
  const failedCount = rows.length - accepted;
  return {
    ok: true,
    message: `“${name}” sent to ${accepted} customer${accepted === 1 ? "" : "s"}${failedCount ? `; ${failedCount} failed (see details below)` : ""}. Delivery updates appear as they arrive.`,
  };
}
