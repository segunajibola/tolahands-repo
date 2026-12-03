import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { getSiteContent } from "@/lib/content";
import { business } from "@/lib/data";
import { About } from "@/sections/About";
import { Team } from "@/sections/Team";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About",
  description: `The story behind ${business.name}: transforming spaces into immersive atmospheres since ${business.yearEstablished}.`,
};

export default async function AboutPage() {
  const content = await getSiteContent();
  return (
    <>
      <PageHeader
        eyebrow={`Est. ${business.yearEstablished}`}
        title={`About ${business.name}`}
        description={business.tagline}
      />
      <About story={content["about.story"]} storyMore={content["about.story_more"]} />
      <Team />
    </>
  );
}
