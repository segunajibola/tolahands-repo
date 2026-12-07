import { Phone } from "lucide-react";
import { waLink } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";

export function FloatingButtons({ phone, whatsappIntl }: { phone?: string; whatsappIntl: string }) {
  return (
    <div className="fixed bottom-6 right-6 z-30 flex flex-col gap-3">
      <a
        href={waLink(whatsappIntl, "Hello TolaHands Events, I'd like to enquire about booking.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] p-3.5 text-white shadow-lg shadow-black/20 transition-transform hover:scale-105"
      >
        <WhatsAppIcon size={24} />
      </a>
      {phone && (
        <a
          href={`tel:${phone}`}
          aria-label="Call us"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--purple)] p-3.5 text-white shadow-lg shadow-black/20 transition-transform hover:scale-105"
        >
          <Phone size={22} />
        </a>
      )}
    </div>
  );
}
