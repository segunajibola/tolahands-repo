import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function scrollToId(id: string) {
  const target = document.querySelector(id);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function waLink(intlNumber: string, message: string) {
  return `https://wa.me/${intlNumber}?text=${encodeURIComponent(message)}`;
}

/** True when `href` is the current page (or a page under it). */
export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Nigerian phone number in WhatsApp's international format (0803… → 234803…). */
export function toWhatsAppNumber(phone: string) {
  const digits = digitsOnly(phone);
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `234${digits.slice(1)}`;
  return digits;
}
