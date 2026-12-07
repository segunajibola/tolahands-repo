"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CalendarHeart, FileText, HeartHandshake, Images, KeyRound, LayoutDashboard, Megaphone, MessageSquareQuote, Phone, Tag, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarHeart },
  { href: "/admin/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/admin/follow-ups", label: "Follow-ups", icon: HeartHandshake },
  { href: "/admin/offers", label: "WhatsApp Offers", icon: Megaphone },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/upload", label: "Upload Images", icon: Upload },
  { href: "/admin/services", label: "Services & Pricing", icon: Tag },
  { href: "/admin/contact", label: "Contact Details", icon: Phone },
  { href: "/admin/content", label: "Content", icon: FileText },
  { href: "/admin/account", label: "Account", icon: KeyRound },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-0">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 font-sans text-sm transition-colors",
              active
                ? "bg-[color:var(--purple)] text-white"
                : "text-[color:var(--ink)] hover:bg-[color:var(--purple-soft)]",
            )}
          >
            <Icon size={17} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
