import { ArrowRight } from "lucide-react";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { GalleryData } from "@/lib/content";

/** Homepage gallery preview: the first few published photos, all clickable. */
export function Gallery({ data, limit = 6 }: { data: GalleryData; limit?: number }) {
  return (
    <Section id="gallery">
      <SectionHeading
        eyebrow="Our Work"
        title="Gallery"
        description="A glimpse of the atmospheres we've styled — from intimate proposals to full-scale celebrations."
      />
      <GalleryGrid images={data.images} limit={limit} />
      {data.images.length > limit && (
        <div className="mt-12 flex justify-center">
          <Button href="/gallery" variant="outline">
            View the full gallery <ArrowRight size={16} />
          </Button>
        </div>
      )}
    </Section>
  );
}
