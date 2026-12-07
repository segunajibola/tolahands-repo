import { TikTokIcon } from "@/components/icons/TikTokIcon";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { socials } from "@/lib/data";
import { cn, waLink } from "@/lib/utils";

/** TikTok and WhatsApp links, used in the footer and on the Contact page. */
export function SocialLinks({
  whatsappIntl,
  light = false,
  className,
}: {
  whatsappIntl: string;
  light?: boolean;
  className?: string;
}) {
  const itemClass = cn(
    "flex h-10 w-10 items-center justify-center rounded-full border transition-colors",
    light
      ? "border-white/30 text-white/85 hover:border-white hover:bg-white hover:text-[color:var(--purple-deep)]"
      : "border-[color:var(--border-soft)] text-[color:var(--purple)] hover:border-[color:var(--purple)] hover:bg-[color:var(--purple)] hover:text-white",
  );
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <a
        href={socials.tiktok.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`TolaHands on TikTok (${socials.tiktok.handle})`}
        className={itemClass}
      >
        <TikTokIcon size={18} />
      </a>
      <a
        href={waLink(whatsappIntl, "Hello TolaHands Events, I'd like to enquire about booking.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with TolaHands on WhatsApp"
        className={itemClass}
      >
        <WhatsAppIcon size={18} />
      </a>
    </div>
  );
}
