import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { galleryImages } from "@/lib/data";

export function Gallery() {
  return (
    <Section id="gallery">
      <SectionHeading
        eyebrow="Our Work"
        title="Gallery"
        description="A glimpse of the atmospheres we've styled — from intimate proposals to full-scale celebrations."
      />

      <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {galleryImages.map((seed, index) => (
          <Reveal
            key={seed}
            delay={(index % 3) * 0.08}
            className={index % 5 === 0 ? "col-span-2 row-span-2 sm:col-span-1" : ""}
          >
            <div className="relative aspect-square overflow-hidden rounded-2xl">
              <Image
                src={`https://picsum.photos/seed/tolahands-${seed}/600/600`}
                alt="TolaHands Events decoration"
                fill
                className="object-cover transition-transform duration-500 hover:scale-110"
                sizes="(min-width: 640px) 33vw, 50vw"
              />
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
