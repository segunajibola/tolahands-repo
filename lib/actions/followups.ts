"use server";

/**
 * Manual follow-ups: the admin sends thank-you and anniversary messages from
 * their own WhatsApp (wa.me links, free) and ticks them off here.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cleanText } from "@/lib/validation";
import { DEFAULT_FOLLOWUPS, FOLLOWUP_KEYS } from "@/lib/whatsapp-templates";

export type FollowupResult = { ok: boolean; message: string; fieldErrors?: Record<string, string> };

const uuid = z.uuid();

function refresh() {
  revalidatePath("/admin/follow-ups");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
}

function dbFail(tag: string, error: { message: string }): FollowupResult {
  console.error(`[followups] ${tag}:`, error.message);
  return { ok: false, message: "Something went wrong. Please try again." };
}

export async function setThanked(id: string, done: boolean): Promise<FollowupResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success || typeof done !== "boolean") return { ok: false, message: "Invalid request." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .update({ thanked_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .select("name");
  if (error) return dbFail("setThanked", error);
  if (!data.length) return { ok: false, message: "That booking no longer exists." };
  refresh();
  return { ok: true, message: done ? `Thank-you to ${data[0].name} marked as sent.` : "Moved back to the to-do list." };
}

export async function setAnniversarySent(id: string, year: number | null): Promise<FollowupResult> {
  await requireAdmin();
  const yearOk = year === null || (Number.isInteger(year) && year >= 2000 && year <= 2200);
  if (!uuid.safeParse(id).success || !yearOk) return { ok: false, message: "Invalid request." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("bookings").update({ anniversary_sent_year: year }).eq("id", id).select("name");
  if (error) return dbFail("setAnniversarySent", error);
  if (!data.length) return { ok: false, message: "That booking no longer exists." };
  refresh();
  return { ok: true, message: year ? `Anniversary message to ${data[0].name} marked as sent.` : "Moved back to the to-do list." };
}

const templateSchema = z
  .string()
  .min(10, "Write a message of at least 10 characters.")
  .max(1000, "Keep the message under 1,000 characters.")
  .refine((value) => value.includes("{name}"), "Include {name} so the message is personal.");

export async function saveFollowupTemplates(formData: FormData): Promise<FollowupResult> {
  await requireAdmin();
  const values = {
    thankYou: cleanText(formData.get("thankYou"), { multiline: true }),
    anniversary: cleanText(formData.get("anniversary"), { multiline: true }),
  };
  const fieldErrors: Record<string, string> = {};
  for (const [field, value] of Object.entries(values)) {
    const parsed = templateSchema.safeParse(value);
    if (!parsed.success) fieldErrors[field] = parsed.error.issues[0].message;
  }
  if (Object.keys(fieldErrors).length) return { ok: false, message: "Please check the highlighted messages.", fieldErrors };

  const supabase = await createClient();
  for (const field of ["thankYou", "anniversary"] as const) {
    const key = FOLLOWUP_KEYS[field];
    const { error } =
      values[field] === DEFAULT_FOLLOWUPS[field]
        ? await supabase.from("site_content").delete().eq("key", key)
        : await supabase.from("site_content").upsert({ key, value: values[field] }, { onConflict: "key" });
    if (error) return dbFail("saveFollowupTemplates", error);
  }
  revalidatePath("/admin/follow-ups");
  return { ok: true, message: "Message templates saved." };
}
