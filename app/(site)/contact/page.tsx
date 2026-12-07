import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { getBusinessSettings, getSiteContent } from "@/lib/content";
import { contact } from "@/lib/data";
import { Booking } from "@/sections/Booking";
import { Contact } from "@/sections/Contact";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getBusinessSettings();
  return {
    title: "Contact & Booking",
    description: `Book TolaHands Events or reach us in ${contact.location}: ${settings.phones.join(", ")}.`,
  };
}

export default async function ContactPage() {
  const [content, settings] = await Promise.all([getSiteContent(), getBusinessSettings()]);
  return (
    <>
      <PageHeader
        eyebrow="Get In Touch"
        title="Contact & Bookings"
        description="Call, WhatsApp or send us your event details below. We'd love to hear what you're planning."
      />
      <Booking
        intro={content["booking.intro"]}
        contact={{ phones: settings.phones, whatsappIntl: settings.whatsappIntl, deposit: settings.deposit }}
      />
      <Contact settings={settings} />
    </>
  );
}
