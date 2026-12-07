import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TikTokIcon } from "@/components/icons/TikTokIcon";
import { SocialLinks } from "@/components/layout/SocialLinks";
import { mapEmbedSrc, type BusinessSettings } from "@/lib/business-settings";
import { socials } from "@/lib/data";

export function Contact({ settings }: { settings: BusinessSettings }) {
  return (
    <Section id="contact" className="bg-[color:var(--purple-soft)]/30">
      <SectionHeading eyebrow="Get In Touch" title="Visit or Reach Us" />

      <div className="mt-14 grid gap-10 lg:grid-cols-2">
        <Reveal>
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-4">
              <MapPin className="mt-1 shrink-0 text-[color:var(--purple)]" size={20} />
              <div>
                <p className="font-serif text-lg text-[color:var(--purple-deep)]">Location</p>
                <p className="font-sans text-sm text-[color:var(--ink-muted)]">{settings.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Phone className="mt-1 shrink-0 text-[color:var(--purple)]" size={20} />
              <div>
                <p className="font-serif text-lg text-[color:var(--purple-deep)]">Phone</p>
                {settings.phones.map((number) => (
                  <a
                    key={number}
                    href={`tel:${number}`}
                    className="block font-sans text-sm text-[color:var(--ink-muted)] hover:text-[color:var(--purple)]"
                  >
                    {number}
                  </a>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Mail className="mt-1 shrink-0 text-[color:var(--purple)]" size={20} />
              <div>
                <p className="font-serif text-lg text-[color:var(--purple-deep)]">Email</p>
                <a
                  href={`mailto:${settings.email}`}
                  className="font-sans text-sm text-[color:var(--ink-muted)] hover:text-[color:var(--purple)]"
                >
                  {settings.email}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Clock className="mt-1 shrink-0 text-[color:var(--purple)]" size={20} />
              <div>
                <p className="font-serif text-lg text-[color:var(--purple-deep)]">Opening Hours</p>
                <p className="font-sans text-sm text-[color:var(--ink-muted)]">{settings.hours}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <TikTokIcon className="mt-1 shrink-0 text-[color:var(--purple)]" size={20} />
              <div>
                <p className="font-serif text-lg text-[color:var(--purple-deep)]">Follow Us</p>
                <a
                  href={socials.tiktok.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-sans text-sm text-[color:var(--ink-muted)] hover:text-[color:var(--purple)]"
                >
                  TikTok {socials.tiktok.handle}
                </a>
                <SocialLinks className="mt-3" whatsappIntl={settings.whatsappIntl} />
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="h-80 overflow-hidden rounded-3xl border border-[color:var(--border-soft)] lg:h-full">
            <iframe
              src={mapEmbedSrc(settings.address)}
              title="TolaHands Events location"
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
