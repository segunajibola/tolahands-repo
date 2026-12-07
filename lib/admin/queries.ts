/**
 * Admin dashboard reads. They use the admin's own session; RLS returns every
 * row (pending, rejected, unpublished) only because public.is_admin() is true.
 * Call requireAdmin() before using any of these.
 */
import "server-only";
import { BUCKETS, storageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { settingsFromRows, type BusinessSettings } from "@/lib/business-settings";
import { addDays, dueAnniversaries, HAPPENED, THANK_YOU_WINDOW_DAYS } from "@/lib/followups";
import { todayInLagos } from "@/lib/validation";
import { DEFAULT_FOLLOWUPS, FOLLOWUP_KEYS } from "@/lib/whatsapp-templates";
import type { BookingRow, BookingStatus, CampaignMessageStatus, CampaignRow, MarketingContactRow, ReviewRow, ReviewStatus, ServiceRow } from "@/types/database";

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

// ---------------------------------------------------------------- Follow-ups (manual thank-you / anniversary)

export async function getFollowups() {
  const supabase = await createClient();
  const today = todayInLagos();
  const [thankYous, recentlyThanked, past] = await Promise.all([
    supabase
      .from("bookings")
      .select("*")
      .in("status", HAPPENED)
      .is("thanked_at", null)
      .lt("event_date", today)
      .gte("event_date", addDays(today, -THANK_YOU_WINDOW_DAYS))
      .order("event_date", { ascending: false })
      .limit(200),
    supabase
      .from("bookings")
      .select("*")
      .not("thanked_at", "is", null)
      .gte("thanked_at", new Date(Date.now() - 30 * 86_400_000).toISOString())
      .order("thanked_at", { ascending: false })
      .limit(20),
    // Anniversaries: any event at least ~11 months ago that went ahead.
    supabase.from("bookings").select("*").in("status", HAPPENED).lte("event_date", addDays(today, -330)).limit(5000),
  ]);
  const error = thankYous.error ?? recentlyThanked.error ?? past.error;
  if (error) throw new Error(`Couldn't load follow-ups: ${error.message}`);
  return {
    today,
    thankYous: thankYous.data ?? [],
    recentlyThanked: recentlyThanked.data ?? [],
    anniversaries: dueAnniversaries(past.data ?? [], today),
  };
}

/** Number of follow-ups waiting (for the overview card). */
export async function getFollowupCount() {
  const { thankYous, anniversaries } = await getFollowups();
  return thankYous.length + anniversaries.filter((a) => a.daysAway <= 7).length;
}

export async function getFollowupTemplates() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_content").select("key, value").in("key", Object.values(FOLLOWUP_KEYS));
  if (error) throw new Error(`Couldn't load message templates: ${error.message}`);
  const saved = new Map(data.map((row) => [row.key, row.value.trim()]));
  return {
    thankYou: saved.get(FOLLOWUP_KEYS.thankYou) || DEFAULT_FOLLOWUPS.thankYou,
    anniversary: saved.get(FOLLOWUP_KEYS.anniversary) || DEFAULT_FOLLOWUPS.anniversary,
  };
}

// ---------------------------------------------------------------- WhatsApp offers

export async function getMarketingContacts(): Promise<MarketingContactRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("marketing_contacts").select("*").order("created_at", { ascending: false }).limit(5000);
  if (error) throw new Error(`Couldn't load contacts: ${error.message}`);
  return data;
}

export async function getSubscribedCount() {
  const supabase = await createClient();
  const { count, error } = await supabase.from("marketing_contacts").select("id", { count: "exact", head: true }).is("opted_out_at", null);
  if (error) throw new Error(`Couldn't count contacts: ${error.message}`);
  return count ?? 0;
}

export type CampaignStats = Record<CampaignMessageStatus, number>;
export type CampaignWithStats = CampaignRow & { stats: CampaignStats };

export async function getCampaigns(limit = 20): Promise<CampaignWithStats[]> {
  const supabase = await createClient();
  const { data: campaigns, error } = await supabase.from("campaigns").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(`Couldn't load campaigns: ${error.message}`);
  if (!campaigns.length) return [];
  const { data: messages, error: messagesError } = await supabase
    .from("campaign_messages")
    .select("campaign_id, status")
    .in("campaign_id", campaigns.map((c) => c.id))
    .limit(50000);
  if (messagesError) throw new Error(`Couldn't load campaign results: ${messagesError.message}`);
  const stats = new Map<string, CampaignStats>();
  for (const message of messages) {
    const entry = stats.get(message.campaign_id) ?? { accepted: 0, sent: 0, delivered: 0, read: 0, failed: 0 };
    entry[message.status]++;
    stats.set(message.campaign_id, entry);
  }
  return campaigns.map((campaign) => ({ ...campaign, stats: stats.get(campaign.id) ?? { accepted: 0, sent: 0, delivered: 0, read: 0, failed: 0 } }));
}
