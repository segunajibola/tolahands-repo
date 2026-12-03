/**
 * Validation shared by the browser forms and the server. The server always
 * re-validates: browser checks are only there to give quick feedback.
 */
import { z } from "zod";
import { CONTENT_MAX_LENGTH } from "@/lib/content-fields";

/** Removes control/zero-width characters and trims; output is still escaped by React when shown. */
export function cleanText(value: unknown, { multiline = false } = {}) {
  if (typeof value !== "string") return "";
  let text = value.normalize("NFC").replace(/[​-‏‪-‮⁠-⁤﻿]/g, "");
  text = multiline
    ? text.replace(/[^\S\n]+/g, " ").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n")
    : text.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ");
  return text.trim();
}

export const FIRST_REVIEW_YEAR = 2015;

export function reviewYears(now = new Date()) {
  const years: number[] = [];
  for (let year = now.getFullYear(); year >= 2022; year--) years.push(year);
  return years;
}

export const reviewSchema = z.object({
  fullName: z.string().min(2, "Please enter your full name.").max(80, "Name is too long (80 characters max)."),
  eventType: z.string().min(2, "Please choose the event or service.").max(80),
  body: z
    .string()
    .min(10, "Please write a little more (at least 10 characters).")
    .max(2000, "Please keep your review under 2,000 characters."),
  eventYear: z.coerce
    .number({ error: "Please choose the year of your event." })
    .int()
    .min(FIRST_REVIEW_YEAR, "Please choose the year of your event.")
    .refine((year) => year <= new Date().getFullYear(), "The event year can't be in the future."),
  rating: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : value),
    z.coerce.number().int().min(1).max(5).optional(),
  ),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

/** Reads and cleans the review fields from a submitted form. */
export function reviewFieldsFromForm(formData: FormData) {
  return {
    fullName: cleanText(formData.get("fullName")),
    eventType: cleanText(formData.get("eventType")),
    body: cleanText(formData.get("body"), { multiline: true }),
    eventYear: cleanText(formData.get("eventYear")),
    rating: cleanText(formData.get("rating")),
  };
}

/** Admin edit of a review (same limits as the public form, plus status). */
export const reviewEditSchema = reviewSchema.extend({
  eventType: z.string().max(80).optional(),
  status: z.enum(["pending", "approved", "rejected"]),
});

export const galleryDetailsSchema = z.object({
  title: z.string().max(120, "Title is too long (120 characters max)."),
  caption: z.string().max(500, "Caption is too long (500 characters max)."),
  categoryId: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.coerce.number().int().positive().nullable(),
  ),
  isPublished: z.boolean(),
});

export const contentValueSchema = z
  .string()
  .max(CONTENT_MAX_LENGTH, `Each field can be up to ${CONTENT_MAX_LENGTH} characters.`);

/** Checks a file's first bytes really are a JPEG, PNG, WebP or AVIF image. */
export function sniffImageType(bytes: Uint8Array): string | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "image/avif";
  return null;
}

export const EXTENSION_FOR_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
