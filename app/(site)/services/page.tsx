import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { getBusinessSettings, getServices, getSiteContent } from "@/lib/content";
import { servicesIntro } from "@/lib/data";
import { Experiences } from "@/sections/Experiences";
import { Services } from "@/sections/Services";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Services",
  description: servicesIntro,
};

export default async function ServicesPage() {
  const [content, services, settings] = await Promise.all([getSiteContent(), getServices(), getBusinessSettings()]);
  return (
    <>
      <PageHeader
        eyebrow="What We Do"
        title="Services & Event Experiences"
        description="Weddings, corporate events, proposals, birthdays and intimate gatherings, each designed around the experience you want to create."
      />
      <Services
        intro={content["services.intro"]}
        services={services}
        pricing={{ startingFrom: settings.startingFrom, note: settings.pricingNote, deposit: settings.deposit }}
      />
      <Experiences />
    </>
  );
}
