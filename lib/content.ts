/**
 * Public data for the website. Every query goes through the anon client, so
 * Row Level Security only ever returns approved reviews and published images.
 *
 * Until Supabase is configured the site shows the built-in content from
 * lib/data.ts, so it never looks broken.
 */
import "server-only";
import { cache } from "react";
import { defaultContent, isContentKey, type SiteContent } from "@/lib/content-fields";
import { settingsFromRows, type BusinessSettings } from "@/lib/business-settings";
import { galleryImages, services as builtInServices, testimonials as builtInTestimonials } from "@/lib/data";
import { publicEnv } from "@/lib/env";
import { imagePlaceholders } from "@/lib/image-placeholders";
import { BUCKETS, storageUrl } from "@/lib/storage";
import { createPublicClient } from "@/lib/supabase/public";
import type { GalleryItem, Service, Testimonial } from "@/types";

/** Public pages re-check the database at most this often (seconds); admin changes refresh them immediately. */
export const PUBLIC_REVALIDATE_SECONDS = 300;

const builtInGallery: GalleryItem[] = galleryImages.map((src, index) => ({
  id: `built-in-${index}`,
  src,
  title: null,
  caption: null,
  category: null,
  width: imagePlaceholders[src]?.width ?? null,
  height: imagePlaceholders[src]?.height ?? null,
  blurDataURL: imagePlaceholders[src]?.blur ?? null,
}));

export const getSiteContent = cache(async (): Promise<SiteContent> => {
  const content = defaultContent();
  if (!publicEnv.hasSupabase) return content;

  const { data, error } = await createPublicClient().from("site_content").select("key, value");
  if (error) {
    console.error("[content] site_content read failed:", error.message);
    return content;
  }
  for (const row of data) {
    if (isContentKey(row.key) && row.value.trim()) content[row.key] = row.value;
  }
  return content;
});

/** Approved reviews, newest event year first, then newest submission first. */
export const getApprovedTestimonials = cache(async (): Promise<Testimonial[]> => {
  if (!publicEnv.hasSupabase) return sortTestimonials(builtInTestimonials);

  const { data, error } = await createPublicClient()
    .from("reviews")
    .select("id, full_name, event_type, body, event_year, rating, photo_path")
    .eq("status", "approved")
    .order("event_year", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[content] reviews read failed:", error.message);
    return sortTestimonials(builtInTestimonials);
  }

  return data.map((row) => ({
    id: row.id,
    quote: row.body,
    name: row.full_name,
    eventType: row.event_type,
    year: row.event_year,
    rating: row.rating,
    photoUrl: row.photo_path ? storageUrl(BUCKETS.reviewPhotos, row.photo_path) : null,
  }));
});

function sortTestimonials(list: Testimonial[]) {
  return [...list].sort((a, b) => b.year - a.year);
}

/** Groups testimonials by year, newest year first (2026, 2025, 2024 …). */
export function groupByYear(list: Testimonial[]) {
  const groups = new Map<number, Testimonial[]>();
  for (const item of list) {
    groups.set(item.year, [...(groups.get(item.year) ?? []), item]);
  }
  return [...groups.entries()].sort(([a], [b]) => b - a).map(([year, items]) => ({ year, items }));
}

export type GalleryData = { images: GalleryItem[]; categories: string[] };

/** Published gallery images in the admin's chosen order. */
export const getPublishedGallery = cache(async (): Promise<GalleryData> => {
  if (!publicEnv.hasSupabase) return { images: builtInGallery, categories: [] };

  const { data, error } = await createPublicClient()
    .from("gallery_images")
    .select("id, storage_path, title, caption, width, height, event_categories(name)")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[content] gallery read failed:", error.message);
    return { images: [], categories: [] };
  }

  const images: GalleryItem[] = data.map((row) => {
    const category = row.event_categories?.name ?? null;
    return {
      id: row.id,
      src: storageUrl(BUCKETS.gallery, row.storage_path),
      title: row.title,
      caption: row.caption,
      category,
      width: row.width,
      height: row.height,
    };
  });

  const categories = [...new Set(images.map((image) => image.category).filter((c): c is string => Boolean(c)))];
  return { images, categories };
});

/** Contact details and package prices (Admin → Contact Details / Services & Pricing). */
export const getBusinessSettings = cache(async (): Promise<BusinessSettings> => {
  if (!publicEnv.hasSupabase) return settingsFromRows([]);
  const { data, error } = await createPublicClient()
    .from("site_content")
    .select("key, value")
    .or("key.like.contact.%,key.like.pricing.%,key.eq.services.pricing_note");
  if (error) {
    console.error("[content] settings read failed:", error.message);
    return settingsFromRows([]);
  }
  return settingsFromRows(data);
});

/** Visible services in the admin's chosen order. */
export const getServices = cache(async (): Promise<Service[]> => {
  if (!publicEnv.hasSupabase) return builtInServices;
  const { data, error } = await createPublicClient()
    .from("services")
    .select("id, title, description, price_from")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[content] services read failed:", error.message);
    return builtInServices;
  }
  return data.map((row) => ({ id: row.id, title: row.title, description: row.description, priceFrom: row.price_from }));
});
