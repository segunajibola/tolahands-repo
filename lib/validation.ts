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

// ---------------------------------------------------------------- Bookings

export const BOOKING_STATUSES = ["new", "contacted", "confirmed", "completed", "cancelled"] as const;

/** Today's date as YYYY-MM-DD in Lagos time (the business's time zone). */
export function todayInLagos(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now);
}

export const bookingSchema = z.object({
  name: z.string().min(2, "Please enter your name.").max(100),
  phone: z
    .string()
    .max(30)
    .refine((value) => value.replace(/\D/g, "").length >= 7, "Please enter a valid phone number."),
  eventType: z.string().min(2, "Please choose the event type.").max(60),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose the event date.")
    .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Please choose a valid date.")
    .refine((value) => value >= todayInLagos(), "The event date can't be in the past."),
  eventTheme: z.string().max(80),
  guestSize: z.string().max(20),
  budget: z.string().max(30),
  additionalInfo: z.string().max(3000),
});

export type BookingInput = z.infer<typeof bookingSchema>;

// ---------------------------------------------------------------- Services, prices, contact

export const serviceSchema = z.object({
  title: z.string().min(2, "Enter a service name.").max(80, "Keep the name under 80 characters."),
  description: z.string().max(300, "Keep the description under 300 characters."),
  priceFrom: z.string().max(40, "Keep the price under 40 characters."),
  isActive: z.boolean(),
});

/** A phone number people can call: 10–15 digits, optional leading +, spaces or dashes allowed. */
export function isValidPhone(value: string) {
  return /^\+?[\d\s()-]+$/.test(value) && value.replace(/\D/g, "").length >= 10 && value.replace(/\D/g, "").length <= 15;
}

export const contactSchema = z.object({
  phones: z
    .array(z.string().refine(isValidPhone, "Enter a valid phone number, e.g. 08128530694."))
    .min(1, "Add at least one phone number.")
    .max(5, "You can list up to 5 phone numbers."),
  whatsapp: z.string().refine(isValidPhone, "Enter a valid WhatsApp number, e.g. 08128530694."),
  email: z.email("Enter a valid email address.").max(120),
  address: z.string().min(5, "Enter the address.").max(200, "Keep the address under 200 characters."),
  hours: z.string().min(3, "Enter your opening hours.").max(120, "Keep this under 120 characters."),
});

export const pricingSchema = z.object({
  startingFrom: z.string().min(1, "Enter the starting price, e.g. ₦500,000.").max(40),
  pricingNote: z.string().min(10, "Write a short pricing note.").max(1500),
  deposit: z.string().min(10, "Describe the deposit policy.").max(500),
});
