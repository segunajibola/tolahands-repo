/**
 * POST /api/reviews — customer review submission from /submit-review.
 *
 * Validates and cleans the fields, checks the optional photo's real type and
 * size, then stores the review with status 'pending' (the database trigger
 * also forces this). Nothing submitted here is ever published automatically.
 */
import { publicEnv } from "@/lib/env";
import { IMAGE_LIMITS, BUCKETS } from "@/lib/storage";
import { createServiceClient } from "@/lib/supabase/admin";
import { EXTENSION_FOR_TYPE, reviewFieldsFromForm, reviewSchema, sniffImageType } from "@/lib/validation";

// Best-effort limit per server instance: 5 submissions per IP per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > MAX_PER_WINDOW;
}

const fail = (error: string, status = 400, fieldErrors?: Record<string, string>) =>
  Response.json({ error, fieldErrors }, { status });

export async function POST(request: Request) {
  if (!publicEnv.hasSupabase || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail("Reviews can't be received online yet. Please send your review to us on WhatsApp.", 503);
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) return fail("Too many submissions. Please try again in a few minutes.", 429);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return fail("We couldn't read your submission. Please try again.");
  }

  // Honeypot: real visitors never see or fill this field. Pretend it worked.
  if (String(formData.get("website") ?? "").trim()) return Response.json({ ok: true });

  const parsed = reviewSchema.safeParse(reviewFieldsFromForm(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return fail("Please check the highlighted fields.", 400, fieldErrors);
  }

  const supabase = createServiceClient();
  let photoPath: string | null = null;

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > IMAGE_LIMITS.reviewMaxBytes) {
      return fail("Your photo is too large (5 MB max).", 400, { photo: "Photo must be 5 MB or smaller." });
    }
    const bytes = new Uint8Array(await photo.arrayBuffer());
    const type = sniffImageType(bytes);
    if (!type || !IMAGE_LIMITS.reviewTypes.includes(type)) {
      return fail("Please upload a JPG, PNG or WebP photo.", 400, { photo: "Use a JPG, PNG or WebP photo." });
    }
    photoPath = `${new Date().getFullYear()}/${crypto.randomUUID()}.${EXTENSION_FOR_TYPE[type]}`;
    const { error: uploadError } = await supabase.storage
      .from(BUCKETS.reviewPhotos)
      .upload(photoPath, bytes, { contentType: type, upsert: false, cacheControl: "31536000" });
    if (uploadError) {
      console.error("[reviews] photo upload failed:", uploadError.message);
      return fail("We couldn't upload your photo. Please try again, or submit without a photo.", 502);
    }
  }

  const { fullName, eventType, body, eventYear, rating } = parsed.data;
  const { error } = await supabase.from("reviews").insert({
    full_name: fullName,
    event_type: eventType,
    body,
    event_year: eventYear,
    rating: rating ?? null,
    photo_path: photoPath,
    status: "pending",
  });

  if (error) {
    console.error("[reviews] insert failed:", error.message);
    if (photoPath) await supabase.storage.from(BUCKETS.reviewPhotos).remove([photoPath]);
    return fail("Something went wrong saving your review. Please try again.", 500);
  }

  return Response.json({ ok: true });
}
