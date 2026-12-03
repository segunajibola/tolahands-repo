import type { Metadata } from "next";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getPublishedGallery } from "@/lib/content";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Gallery",
  description: "Weddings, proposals, birthdays and corporate events styled by TolaHands Events.",
};

export default async function GalleryPage() {
  const { images, categories } = await getPublishedGallery();
  return (
    <>
      <PageHeader
        eyebrow="Our Work"
        title="Gallery"
        description="A glimpse of the atmospheres we've styled. Tap any photograph to view it full screen and browse the collection."
      />
      <Section className="!pt-4 sm:!pt-8">
        <GalleryGrid images={images} categories={categories} />
      </Section>
    </>
  );
}
