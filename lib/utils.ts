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
