/**
 * Contact details and package prices, editable under Admin → Contact Details
 * and Admin → Services & Pricing. Stored as rows in `site_content`; anything
 * not saved yet falls back to the original values in lib/data.ts.
 */
import { contact, pricing } from "@/lib/data";
import { toWhatsAppNumber } from "@/lib/utils";

export const SETTINGS_KEYS = {
  phones: "contact.phones",
  whatsapp: "contact.whatsapp",
  email: "contact.email",
  address: "contact.address",
  hours: "contact.hours",
  startingFrom: "pricing.starting_from",
  deposit: "pricing.deposit",
  pricingNote: "services.pricing_note",
} as const;

export type SettingsField = keyof typeof SETTINGS_KEYS;

export type BusinessSettings = {
  phones: string[];
  whatsapp: string;
  /** WhatsApp number in international format for wa.me links (e.g. 2348128530694). */
  whatsappIntl: string;
  email: string;
  address: string;
  hours: string;
  startingFrom: string;
  deposit: string;
  pricingNote: string;
};

export const MAX_PHONES = 5;

export function defaultSettings(): BusinessSettings {
  return {
    phones: [...contact.phoneNumbers],
    whatsapp: contact.whatsappNumber,
    whatsappIntl: contact.whatsappIntl,
    email: contact.email,
    address: contact.address,
    hours: contact.openingHours,
    startingFrom: pricing.startingFrom,
    deposit: pricing.deposit,
    pricingNote: pricing.note,
  };
}

/** Builds settings from saved site_content rows, using defaults for anything missing. */
export function settingsFromRows(rows: { key: string; value: string }[]): BusinessSettings {
  const settings = defaultSettings();
  const saved = new Map(rows.map((row) => [row.key, row.value.trim()]));
  const get = (field: SettingsField) => saved.get(SETTINGS_KEYS[field]) || undefined;

  const phones = get("phones")?.split("\n").map((p) => p.trim()).filter(Boolean);
  if (phones?.length) settings.phones = phones.slice(0, MAX_PHONES);
  settings.whatsapp = get("whatsapp") ?? settings.whatsapp;
  settings.whatsappIntl = toWhatsAppNumber(settings.whatsapp);
  settings.email = get("email") ?? settings.email;
  settings.address = get("address") ?? settings.address;
  settings.hours = get("hours") ?? settings.hours;
  settings.startingFrom = get("startingFrom") ?? settings.startingFrom;
  settings.deposit = get("deposit") ?? settings.deposit;
  settings.pricingNote = get("pricingNote") ?? settings.pricingNote;
  return settings;
}

export function mapEmbedSrc(address: string) {
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
}
