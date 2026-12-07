"use server";

/**
 * Admin Server Actions. Every action:
 *   1. calls requireAdmin() — signed-in admin, or redirect/404;
 *   2. validates its input on the server;
 *   3. writes through the admin's own session, so Row Level Security
 *      (public.is_admin()) enforces the rules a second time.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_FIELDS } from "@/lib/content-fields";
import { BUCKETS } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import {
  BOOKING_STATUSES,
  cleanText,
  contentValueSchema,
  galleryDetailsSchema,
  reviewEditSchema,
  reviewFieldsFromForm,
} from "@/lib/validation";

export type ActionResult = { ok: boolean; message: string; fieldErrors?: Record<string, string> };

const uuid = z.uuid();
const statusSchema = z.enum(["pending", "approved", "rejected"]);
const storagePathSchema = z.string().regex(/^\d{4}\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/);

const ok = (message: string): ActionResult => ({ ok: true, message });
const fail = (message: string, fieldErrors?: Record<string, string>): ActionResult => ({
  ok: false,
  message,
  fieldErrors,
});

function dbFail(tag: string, error: { message: string } | null, message = "Something went wrong. Please try again.") {
  console.error(`[admin] ${tag}:`, error?.message);
  return fail(message);
}

/** Public pages are cached; refresh them all after any change. */
function refreshSite() {
  revalidatePath("/", "layout");
}

function firstErrors(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
  return fieldErrors;
}

// ---------------------------------------------------------------- Reviews

export async function setReviewStatus(id: string, status: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success || !statusSchema.safeParse(status).success) return fail("Invalid request.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .update({ status: status as z.infer<typeof statusSchema> })
    .eq("id", id)
    .select("id");
  if (error) return dbFail("setReviewStatus", error);
  if (!data.length) return fail("That review no longer exists.");

  refreshSite();
  const label = status === "approved" ? "approved and now live" : status === "rejected" ? "rejected" : "moved back to pending";
  return ok(`Review ${label}.`);
}

export async function updateReview(id: string, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");

  const parsed = reviewEditSchema.safeParse({ ...reviewFieldsFromForm(formData), status: formData.get("status") });
  if (!parsed.success) return fail("Please check the highlighted fields.", firstErrors(parsed.error));

  const { fullName, eventType, body, eventYear, rating, status } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .update({
      full_name: fullName,
      event_type: eventType ? eventType : null,
      body,
      event_year: eventYear,
      rating: rating ?? null,
      status,
    })
    .eq("id", id)
    .select("id");
  if (error) return dbFail("updateReview", error);
  if (!data.length) return fail("That review no longer exists.");

  refreshSite();
  return ok("Review saved.");
}

export async function deleteReview(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("reviews").delete().eq("id", id).select("photo_path");
  if (error) return dbFail("deleteReview", error);
  if (!data.length) return fail("That review no longer exists.");

  const photo = data[0].photo_path;
  if (photo) {
    const { error: storageError } = await supabase.storage.from(BUCKETS.reviewPhotos).remove([photo]);
    if (storageError) console.error("[admin] review photo delete failed:", storageError.message);
  }

  refreshSite();
  return ok("Review deleted.");
}

// ---------------------------------------------------------------- Gallery

const newImageSchema = z.object({
  storagePath: storagePathSchema,
  width: z.number().int().positive().max(20000).nullable(),
  height: z.number().int().positive().max(20000).nullable(),
  title: z.string().max(120),
  caption: z.string().max(500),
  categoryId: z.number().int().positive().nullable(),
  isPublished: z.boolean(),
});

export type NewGalleryImage = z.input<typeof newImageSchema>;

/**
 * Records images the admin's browser has just uploaded to the `gallery`
 * bucket (the upload itself is checked by the bucket's admin-only policy).
 * New images go to the end of the display order.
 */
export async function createGalleryImages(images: NewGalleryImage[]): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.array(newImageSchema).min(1).max(30).safeParse(
    images.map((image) => ({ ...image, title: cleanText(image.title), caption: cleanText(image.caption) })),
  );
  if (!parsed.success) return fail("Some image details were invalid. Please try again.");

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("gallery_images")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const start = (last?.sort_order ?? 0) + 1;

  const { error } = await supabase.from("gallery_images").insert(
    parsed.data.map((image, index) => ({
      storage_path: image.storagePath,
      width: image.width,
      height: image.height,
      title: image.title || null,
      caption: image.caption || null,
      category_id: image.categoryId,
      is_published: image.isPublished,
      sort_order: start + index,
    })),
  );
  if (error) {
    // Don't leave orphaned files behind if the rows couldn't be saved.
    await supabase.storage.from(BUCKETS.gallery).remove(parsed.data.map((image) => image.storagePath));
    return dbFail("createGalleryImages", error, "The images uploaded but couldn't be saved. Please try again.");
  }

  refreshSite();
  const count = parsed.data.length;
  return ok(`${count} image${count === 1 ? "" : "s"} added${parsed.data.every((i) => i.isPublished) ? " and published" : ""}.`);
}

export async function updateGalleryImage(id: string, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");

  const parsed = galleryDetailsSchema.safeParse({
    title: cleanText(formData.get("title")),
    caption: cleanText(formData.get("caption"), { multiline: true }),
    categoryId: formData.get("categoryId"),
    isPublished: formData.get("isPublished") === "on",
  });
  if (!parsed.success) return fail("Please check the highlighted fields.", firstErrors(parsed.error));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gallery_images")
    .update({
      title: parsed.data.title || null,
      caption: parsed.data.caption || null,
      category_id: parsed.data.categoryId,
      is_published: parsed.data.isPublished,
    })
    .eq("id", id)
    .select("id");
  if (error) return dbFail("updateGalleryImage", error);
  if (!data.length) return fail("That image no longer exists.");

  refreshSite();
  return ok("Image details saved.");
}

export async function setGalleryPublished(id: string, isPublished: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success || typeof isPublished !== "boolean") return fail("Invalid request.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gallery_images")
    .update({ is_published: isPublished })
    .eq("id", id)
    .select("id");
  if (error) return dbFail("setGalleryPublished", error);
  if (!data.length) return fail("That image no longer exists.");

  refreshSite();
  return ok(isPublished ? "Image published." : "Image hidden from the website.");
}

/** Saves a new display order: `ids` lists every image, first shown first. */
export async function reorderGallery(ids: string[]): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.array(uuid).min(1).max(1000).safeParse(ids);
  if (!parsed.success || new Set(parsed.data).size !== parsed.data.length) return fail("Invalid order.");

  const supabase = await createClient();
  const results = await Promise.all(
    parsed.data.map((id, index) => supabase.from("gallery_images").update({ sort_order: index + 1 }).eq("id", id)),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) return dbFail("reorderGallery", failed.error, "The new order couldn't be saved. Please try again.");

  refreshSite();
  return ok("Display order saved.");
}

export async function deleteGalleryImage(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("gallery_images").delete().eq("id", id).select("storage_path");
  if (error) return dbFail("deleteGalleryImage", error);
  if (!data.length) return fail("That image no longer exists.");

  const { error: storageError } = await supabase.storage.from(BUCKETS.gallery).remove([data[0].storage_path]);
  refreshSite();
  if (storageError) {
    console.error("[admin] gallery file delete failed:", storageError.message);
    return ok("Image removed from the website, but its file couldn't be deleted from storage.");
  }
  return ok("Image deleted.");
}

// ---------------------------------------------------------------- Content

/** Saves the editable site text. An emptied field goes back to its default. */
export async function saveContent(formData: FormData): Promise<ActionResult> {
  await requireAdmin();

  const upserts: { key: string; value: string }[] = [];
  const cleared: string[] = [];
  const fieldErrors: Record<string, string> = {};

  for (const field of CONTENT_FIELDS) {
    const value = cleanText(formData.get(field.key), { multiline: true });
    const parsed = contentValueSchema.safeParse(value);
    if (!parsed.success) {
      fieldErrors[field.key] = parsed.error.issues[0]?.message ?? "Invalid value.";
      continue;
    }
    if (!value || value === field.defaultValue) cleared.push(field.key);
    else upserts.push({ key: field.key, value });
  }
  if (Object.keys(fieldErrors).length) return fail("Please check the highlighted fields.", fieldErrors);

  const supabase = await createClient();
  if (upserts.length) {
    const { error } = await supabase.from("site_content").upsert(upserts, { onConflict: "key" });
    if (error) return dbFail("saveContent upsert", error);
  }
  if (cleared.length) {
    const { error } = await supabase.from("site_content").delete().in("key", cleared);
    if (error) return dbFail("saveContent reset", error);
  }

  refreshSite();
  return ok("Website text saved.");
}

// ---------------------------------------------------------------- Bookings

const bookingStatusSchema = z.enum(BOOKING_STATUSES);

export async function setBookingStatus(id: string, status: string): Promise<ActionResult> {
  await requireAdmin();
  const parsed = bookingStatusSchema.safeParse(status);
  if (!uuid.safeParse(id).success || !parsed.success) return fail("Invalid request.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("bookings").update({ status: parsed.data }).eq("id", id).select("id");
  if (error) return dbFail("setBookingStatus", error);
  if (!data.length) return fail("That booking no longer exists.");

  revalidatePath("/admin", "layout");
  return ok(`Booking marked as ${parsed.data}.`);
}

export async function saveBookingNotes(id: string, notes: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");
  const value = cleanText(notes, { multiline: true });
  if (value.length > 2000) return fail("Notes can be up to 2,000 characters.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("bookings").update({ admin_notes: value || null }).eq("id", id).select("id");
  if (error) return dbFail("saveBookingNotes", error);
  if (!data.length) return fail("That booking no longer exists.");

  revalidatePath("/admin", "layout");
  return ok("Notes saved.");
}

export async function deleteBooking(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Invalid request.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("bookings").delete().eq("id", id).select("id");
  if (error) return dbFail("deleteBooking", error);
  if (!data.length) return fail("That booking no longer exists.");

  revalidatePath("/admin", "layout");
  return ok("Booking deleted.");
}
