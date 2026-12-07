import Link from "next/link";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/admin/offers", label: "Campaigns" },
  { href: "/admin/offers/contacts", label: "Contacts" },
];

export function OffersTabs({ active }: { active: "/admin/offers" | "/admin/offers/contacts" }) {
  return (
    <div className="flex gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={active === tab.href ? "page" : undefined}
          className={cn(
            "rounded-full border px-4 py-2 font-sans text-sm transition-colors",
            active === tab.href
              ? "border-[color:var(--purple)] bg-[color:var(--purple)] text-white"
              : "border-[color:var(--border-soft)] bg-white text-[color:var(--ink)] hover:border-[color:var(--purple)]",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
