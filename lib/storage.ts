/** Storage buckets created by supabase/migrations. */
export const BUCKETS = {
  gallery: "gallery",
  reviewPhotos: "review-photos",
} as const;

export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS];

export const IMAGE_LIMITS = {
  /** Accepted upload types (also enforced by the Storage bucket itself). */
  galleryTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
  galleryMaxBytes: 10 * 1024 * 1024,
  reviewTypes: ["image/jpeg", "image/png", "image/webp"],
  reviewMaxBytes: 5 * 1024 * 1024,
  /** Longest side after the browser resizes a photo before uploading. */
  galleryMaxDimension: 2400,
  reviewMaxDimension: 1600,
};

/** Permanent public URL for an object in a public bucket. */
export function storageUrl(bucket: BucketName, path: string) {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${bucket}/${encoded}`;
}
