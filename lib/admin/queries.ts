/**
 * Admin dashboard reads. They use the admin's own session; RLS returns every
 * row (pending, rejected, unpublished) only because public.is_admin() is true.
 * Call requireAdmin() before using any of these.
 */
import "server-only";
import { BUCKETS, storageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { settingsFromRows, type BusinessSettings } from "@/lib/business-settings";
import type { BookingRow, BookingStatus, ReviewRow, ReviewStatus, ServiceRow } from "@/types/database";

export type AdminReview = ReviewRow & { photoUrl: string | null };

export type AdminGalleryImage = {
  id: string;
  src: string;
  storagePath: string;
  title: string | null;
  caption: string | null;
  categoryId: number | null;
  categoryName: string | null;
  isPublished: boolean;
  sortOrder: number;
  width: number | null;
  height: number | null;
  createdAt: string;
};

export type Category = { id: number; name: string };

function withPhoto(row: ReviewRow): AdminReview {
  return { ...row, photoUrl: row.photo_path ? storageUrl(BUCKETS.reviewPhotos, row.photo_path) : null };
}

export async function getReviewCounts() {
  const supabase = await createClient();
  const count = async (status?: ReviewStatus) => {
    let query = supabase.from("reviews").select("id", { count: "exact", head: true });
    if (status) query = query.eq("status", status);
    const { count: total, error } = await query;
    if (error) throw new Error(`Couldn't count reviews: ${error.message}`);
    return total ?? 0;
  };
  const [total, pending, approved, rejected] = await Promise.all([
    count(),
    count("pending"),
    count("approved"),
    count("rejected"),
  ]);
  return { total, pending, approved, rejected };
}

export async function getGalleryCounts() {
  const supabase = await createClient();
  const [all, published] = await Promise.all([
    supabase.from("gallery_images").select("id", { count: "exact", head: true }),
    supabase.from("gallery_images").select("id", { count: "exact", head: true }).eq("is_published", true),
  ]);
  if (all.error || published.error) throw new Error("Couldn't count gallery images.");
  return { total: all.count ?? 0, published: published.count ?? 0 };
}

export async function getRecentReviews(limit = 5): Promise<AdminReview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Couldn't load reviews: ${error.message}`);
  return data.map(withPhoto);
}

export async function getReviews(status: ReviewStatus | "all"): Promise<AdminReview[]> {
  const supabase = await createClient();
  let query = supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(500);
  if (status !== "all") query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw new Error(`Couldn't load reviews: ${error.message}`);
  return data.map(withPhoto);
}

export async function getAdminGallery(): Promise<AdminGalleryImage[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gallery_images")
    .select("*, event_categories(name)")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load gallery: ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    src: storageUrl(BUCKETS.gallery, row.storage_path),
    storagePath: row.storage_path,
    title: row.title,
    caption: row.caption,
    categoryId: row.category_id,
    categoryName: row.event_categories?.name ?? null,
    isPublished: row.is_published,
    sortOrder: row.sort_order,
    width: row.width,
    height: row.height,
    createdAt: row.created_at,
  }));
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("event_categories").select("id, name").order("sort_order");
  if (error) throw new Error(`Couldn't load categories: ${error.message}`);
  return data;
}

export async function getSavedContent(): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_content").select("key, value");
  if (error) throw new Error(`Couldn't load site content: ${error.message}`);
  return Object.fromEntries(data.map((row) => [row.key, row.value]));
}

// ---------------------------------------------------------------- Bookings

export type BookingFilter = BookingStatus | "open" | "all";
const OPEN_STATUSES: BookingStatus[] = ["new", "contacted", "confirmed"];

export async function getBookingCounts(): Promise<Record<BookingFilter, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("bookings").select("status").limit(10000);
  if (error) throw new Error(`Couldn't count bookings: ${error.message}`);
  const counts: Record<BookingFilter, number> = { open: 0, new: 0, contacted: 0, confirmed: 0, completed: 0, cancelled: 0, all: data.length };
  for (const row of data) {
    counts[row.status]++;
    if (OPEN_STATUSES.includes(row.status)) counts.open++;
  }
  return counts;
}

/** Open bookings are sorted by event date (soonest first); everything else newest request first. */
export async function getBookings(filter: BookingFilter): Promise<BookingRow[]> {
  const supabase = await createClient();
  let query = supabase.from("bookings").select("*").limit(500);
  if (filter === "open") query = query.in("status", OPEN_STATUSES).order("event_date", { ascending: true });
  else if (filter !== "all") query = query.eq("status", filter).order("created_at", { ascending: false });
  else query = query.order("created_at", { ascending: false });
  const { data, error } = await query;
  if (error) throw new Error(`Couldn't load bookings: ${error.message}`);
  return data;
}

export async function getRecentBookings(limit = 5): Promise<BookingRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("bookings").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(`Couldn't load bookings: ${error.message}`);
  return data;
}

// ---------------------------------------------------------------- Services & settings

export async function getAdminServices(): Promise<ServiceRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("services").select("*").order("sort_order").order("created_at");
  if (error) throw new Error(`Couldn't load services: ${error.message}`);
  return data;
}

export async function getAdminSettings(): Promise<BusinessSettings> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_content").select("key, value");
  if (error) throw new Error(`Couldn't load settings: ${error.message}`);
  return settingsFromRows(data);
}

// ---------------------------------------------------------------- Calendar

/** Bookings whose event date falls between two YYYY-MM-DD dates (inclusive). */
export async function getBookingsBetween(start: string, end: string, statuses: BookingStatus[]): Promise<BookingRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .gte("event_date", start)
    .lte("event_date", end)
    .in("status", statuses)
    .order("event_date", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(1000);
  if (error) throw new Error(`Couldn't load the calendar: ${error.message}`);
  return data;
}
