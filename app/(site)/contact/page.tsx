import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { getSiteContent } from "@/lib/content";
import { contact } from "@/lib/data";
import { Booking } from "@/sections/Booking";
import { Contact } from "@/sections/Contact";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Contact & Booking",
  description: `Book TolaHands Events or reach us in ${contact.location}: ${contact.phoneNumbers.join(", ")}.`,
};

export default async function ContactPage() {
  const content = await getSiteContent();
  return (
    <>
      <PageHeader
        eyebrow="Get In Touch"
        title="Contact & Bookings"
        description="Call, WhatsApp or send us your event details below. We'd love to hear what you're planning."
      />
      <Booking intro={content["booking.intro"]} />
      <Contact />
    </>
  );
}
