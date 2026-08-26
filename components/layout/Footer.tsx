import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Container } from "@/components/ui/Container";
import { business, contact, navLinks } from "@/lib/data";

export function Footer() {
  return (
    <footer className="bg-[color:var(--purple-deep)] pt-16 pb-28 text-white/85 sm:pb-8">
      <Container className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <Logo light />
          <p className="font-sans text-sm leading-relaxed text-white/70">
            {business.description}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="font-serif text-lg text-white">Quick Links</h3>
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="font-sans text-sm text-white/70 transition-colors hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="font-serif text-lg text-white">Contact</h3>
          <a
            href={`tel:${contact.phoneNumbers[0]}`}
            className="flex items-start gap-2 font-sans text-sm text-white/70 transition-colors hover:text-white"
          >
            <Phone size={16} className="mt-0.5 shrink-0" />
            {contact.phoneNumbers.join(" / ")}
          </a>
          <a
            href={`mailto:${contact.email}`}
            className="flex items-start gap-2 font-sans text-sm text-white/70 transition-colors hover:text-white"
          >
            <Mail size={16} className="mt-0.5 shrink-0" />
            {contact.email}
          </a>
          <span className="flex items-start gap-2 font-sans text-sm text-white/70">
            <MapPin size={16} className="mt-0.5 shrink-0" />
            {contact.address}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="font-serif text-lg text-white">Hours</h3>
          <p className="font-sans text-sm text-white/70">{contact.openingHours}</p>
        </div>
      </Container>

      <Container className="mt-12 border-t border-white/15 pt-6">
        <p className="max-w-[calc(100%-4.5rem)] font-sans text-xs text-white/50 sm:max-w-none">
          © {new Date().getFullYear()} {business.name}. All rights reserved. Est. {business.yearEstablished}.
        </p>
      </Container>
    </footer>
  );
}
