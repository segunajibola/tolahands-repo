"use server";

/**
 * Admin actions for services, package prices and contact details.
 * Same pattern as lib/actions/admin.ts: requireAdmin(), server-side
 * validation, then writes through the admin's own session (RLS applies).
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { defaultSettings, SETTINGS_KEYS, type SettingsField } from "@/lib/business-settings";
import { createClient } from "@/lib/supabase/server";
import { cleanText, contactSchema, pricingSchema, serviceSchema } from "@/lib/validation";

export type SettingsResult = { ok: boolean; message: string; fieldErrors?: Record<string, string> };

const uuid = z.uuid();
const ok = (message: string): SettingsResult => ({ ok: true, message });
const fail = (message: string, fieldErrors?: Record<string, string>): SettingsResult => ({ ok: false, message, fieldErrors });

function dbFail(tag: string, error: { message: string } | null) {
  console.error(`[settings] ${tag}:`, error?.message);
  return fail("Something went wrong saving your changes. Please try again.");
}

function firstErrors(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 1 ? issue.path.join(".") : String(issue.path[0] ?? "form");
    fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}

/** Public pages are cached; refresh them all after any change. */
function refreshSite() {
  revalidatePath("/", "layout");
}

/** Saves settings; values equal to the original default are removed so they keep following it. */
async function saveSettings(values: Partial<Record<SettingsField, string>>) {
  const defaults = defaultSettings();
  const defaultText: Record<SettingsField, string> = {
    phones: defaults.phones.join("\n"),
    whatsapp: defaults.whatsapp,
    email: defaults.email,
    address: defaults.address,
    hours: defaults.hours,
    startingFrom: defaults.startingFrom,
    deposit: defaults.deposit,
    pricingNote: defaults.pricingNote,
  };
  const upserts: { key: string; value: string }[] = [];
  const cleared: string[] = [];
  for (const [field, value] of Object.entries(values) as [SettingsField, string][]) {
    if (value === defaultText[field]) cleared.push(SETTINGS_KEYS[field]);
    else upserts.push({ key: SETTINGS_KEYS[field], value });
  }

  const supabase = await createClient();
  if (upserts.length) {
    const { error } = await supabase.from("site_content").upsert(upserts, { onConflict: "key" });
    if (error) return error;
  }
  if (cleared.length) {
    const { error } = await supabase.from("site_content").delete().in("key", cleared);
    if (error) return error;
  }
  return null;
}

// ---------------------------------------------------------------- Contact details

export async function saveContactDetails(formData: FormData): Promise<SettingsResult> {
  await requireAdmin();
  const phones = formData
    .getAll("phones")
    .map((value) => cleanText(value))
    .filter(Boolean);

  const parsed = contactSchema.safeParse({
    phones,
    whatsapp: cleanText(formData.get("whatsapp")),
    email: cleanText(formData.get("email")).toLowerCase(),
    address: cleanText(formData.get("address")),
    hours: cleanText(formData.get("hours")),
  });
  if (!parsed.success) return fail("Please check the highlighted fields.", firstErrors(parsed.error));

  const unique = [...new Set(parsed.data.phones)];
  const error = await saveSettings({
    phones: unique.join("\n"),
    whatsapp: parsed.data.whatsapp,
    email: parsed.data.email,
    address: parsed.data.address,
    hours: parsed.data.hours,
  });
  if (error) return dbFail("saveContactDetails", error);

  refreshSite();
  return ok("Contact details saved. They're now updated across the website.");
}

// ---------------------------------------------------------------- Pricing

export async function savePricing(formData: FormData): Promise<SettingsResult> {
  await requireAdmin();
  const parsed = pricingSchema.safeParse({
    startingFrom: cleanText(formData.get("startingFrom")),
    pricingNote: cleanText(formData.get("pricingNote"), { multiline: true }),
    deposit: cleanText(formData.get("deposit"), { multiline: true }),
  });
  if (!parsed.success) return fail("Please check the highlighted fields.", firstErrors(parsed.error));

  const error = await saveSettings(parsed.data);
  if (error) return dbFail("savePricing", error);

  refreshSite();
  return ok("Pricing saved.");
}

// ---------------------------------------------------------------- Services

function serviceFields(formData: FormData) {
  return serviceSchema.safeParse({
    title: cleanText(formData.get("title")),
    description: cleanText(formData.get("description"), { multiline: true }),
    priceFrom: cleanText(formData.get("priceFrom")),
    isActive: formData.get("isActive") === "on",
  });
}

export async function createService(formData: FormData): Promise<SettingsResult> {
  await requireAdmin();
  const parsed = serviceFields(formData);
  if (!parsed.success) return fail("Please check the highlighted fields.", firstErrors(parsed.error));

  const supabase = await createClient();
  const { data: last } = await supabase.from("services").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("services").insert({
    title: parsed.data.title,
    description: parsed.data.description || null,
    price_from: parsed.data.priceFrom || null,
    is_active: parsed.data.isActive,
    sort_order: (last?.sort_order ?? 0) + 1,
  });
  if (error) return dbFail("createService", error);

  refreshSite();
  return ok(`“${parsed.data.title}” added${parsed.data.isActive ? "" : " (hidden)"}.`);
}

export async function updateService(id: string, formData: FormData): Promise<SettingsResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");
  const parsed = serviceFields(formData);
  if (!parsed.success) return fail("Please check the highlighted fields.", firstErrors(parsed.error));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .update({
      title: parsed.data.title,
      description: parsed.data.description || null,
      price_from: parsed.data.priceFrom || null,
      is_active: parsed.data.isActive,
    })
    .eq("id", id)
    .select("id");
  if (error) return dbFail("updateService", error);
  if (!data.length) return fail("That service no longer exists.");

  refreshSite();
  return ok("Service saved.");
}

export async function setServiceVisible(id: string, isActive: boolean): Promise<SettingsResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success || typeof isActive !== "boolean") return fail("Invalid request.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("services").update({ is_active: isActive }).eq("id", id).select("id");
  if (error) return dbFail("setServiceVisible", error);
  if (!data.length) return fail("That service no longer exists.");

  refreshSite();
  return ok(isActive ? "Service shown on the website." : "Service hidden from the website.");
}

export async function reorderServices(ids: string[]): Promise<SettingsResult> {
  await requireAdmin();
  const parsed = z.array(uuid).min(1).max(100).safeParse(ids);
  if (!parsed.success || new Set(parsed.data).size !== parsed.data.length) return fail("Invalid order.");

  const supabase = await createClient();
  const results = await Promise.all(
    parsed.data.map((id, index) => supabase.from("services").update({ sort_order: index + 1 }).eq("id", id)),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) return dbFail("reorderServices", failed.error);

  refreshSite();
  return ok("Order saved.");
}

export async function deleteService(id: string): Promise<SettingsResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("services").delete().eq("id", id).select("title");
  if (error) return dbFail("deleteService", error);
  if (!data.length) return fail("That service no longer exists.");

  refreshSite();
  return ok(`“${data[0].title}” deleted.`);
}
