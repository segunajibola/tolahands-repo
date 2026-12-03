import { business, pricing, servicesIntro } from "@/lib/data";

/**
 * Site text the admin can edit under Admin → Content. Each page reads the
 * saved value, or this default when nothing has been saved yet.
 */
export const CONTENT_FIELDS = [
  {
    key: "home.intro",
    label: "Homepage introduction",
    help: "Shown under the TolaHands Events name at the top of the homepage.",
    defaultValue: business.description,
  },
  {
    key: "about.story",
    label: "About page: main paragraph",
    help: "First paragraph of “Our Story”.",
    defaultValue: business.description,
  },
  {
    key: "about.story_more",
    label: "About page: second paragraph",
    help: "Second paragraph of “Our Story”.",
    defaultValue: business.descriptionExtended,
  },
  {
    key: "services.intro",
    label: "Services introduction",
    help: "Shown under the Services heading.",
    defaultValue: servicesIntro,
  },
  {
    key: "services.pricing_note",
    label: "Pricing note",
    help: "Shown in the “Packages begin from” panel.",
    defaultValue: pricing.note,
  },
  {
    key: "booking.intro",
    label: "Booking form introduction",
    help: "Shown above the booking form on the Contact page.",
    defaultValue:
      "Tell us about your event and the experience you have in mind, and we'll get back to you with a tailored plan. You can also reach us directly by phone or WhatsApp.",
  },
] as const;

export type ContentKey = (typeof CONTENT_FIELDS)[number]["key"];
export type SiteContent = Record<ContentKey, string>;

export const CONTENT_MAX_LENGTH = 1500;

export function defaultContent(): SiteContent {
  return Object.fromEntries(CONTENT_FIELDS.map((field) => [field.key, field.defaultValue])) as SiteContent;
}

export function isContentKey(key: string): key is ContentKey {
  return CONTENT_FIELDS.some((field) => field.key === key);
}
