import Link from "next/link";
import { Mail, MapPin, MessageSquareHeart, Phone } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { SocialLinks } from "@/components/layout/SocialLinks";
import { Container } from "@/components/ui/Container";
import type { BusinessSettings } from "@/lib/business-settings";
import { bookingHref, business, navLinks, reviewHref, socials } from "@/lib/data";

export function Footer({ settings }: { settings: BusinessSettings }) {
  return (
    <footer className="bg-[color:var(--purple-deep)] pt-16 pb-28 text-white/85 sm:pb-8">
      <Container className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <Logo light />
          <p className="font-sans text-sm leading-relaxed text-white/70">
            {business.description}
          </p>
          <SocialLinks light whatsappIntl={settings.whatsappIntl} />
          <a
            href={socials.tiktok.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-sans text-xs text-white/60 transition-colors hover:text-white"
          >
            TikTok: {socials.tiktok.handle}
          </a>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="font-serif text-lg text-white">Quick Links</h3>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-sans text-sm text-white/70 transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          <Link href={bookingHref} className="font-sans text-sm text-white/70 transition-colors hover:text-white">
            Book Now
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="font-serif text-lg text-white">Contact</h3>
          <div className="flex items-start gap-2 font-sans text-sm text-white/70">
            <Phone size={16} className="mt-0.5 shrink-0" />
            <div className="flex flex-col gap-1">
              {settings.phones.map((number) => (
                <a key={number} href={`tel:${number}`} className="transition-colors hover:text-white">
                  {number}
                </a>
              ))}
            </div>
          </div>
          <a
            href={`mailto:${settings.email}`}
            className="flex items-start gap-2 break-all font-sans text-sm text-white/70 transition-colors hover:text-white"
          >
            <Mail size={16} className="mt-0.5 shrink-0" />
            {settings.email}
          </a>
          <span className="flex items-start gap-2 font-sans text-sm text-white/70">
            <MapPin size={16} className="mt-0.5 shrink-0" />
            {settings.address}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="font-serif text-lg text-white">Hours</h3>
          <p className="font-sans text-sm text-white/70">{settings.hours}</p>

          <h3 className="mt-4 font-serif text-lg text-white">Celebrated with us?</h3>
          <Link
            href={reviewHref}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-[color:var(--gold)] px-5 py-2.5 font-sans text-sm font-medium text-[color:var(--gold)] transition-colors hover:bg-[color:var(--gold)] hover:text-[color:var(--purple-deep)]"
          >
            <MessageSquareHeart size={16} />
            Leave a Review
          </Link>
        </div>
      </Container>

      <Container className="mt-12 flex flex-col gap-2 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[calc(100%-4.5rem)] font-sans text-xs text-white/50 sm:max-w-none">
          © {new Date().getFullYear()} {business.name}. All rights reserved. Est. {business.yearEstablished}.
        </p>
        <Link href="/privacy" className="font-sans text-xs text-white/60 transition-colors hover:text-white">
          Privacy Policy
        </Link>
      </Container>
    </footer>
  );
}
