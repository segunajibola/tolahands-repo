import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { business, targetAudience } from "@/lib/data";

export function About() {
  return (
    <Section id="about">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <div className="relative aspect-4/5 overflow-hidden rounded-3xl">
            <Image
              src="https://picsum.photos/seed/tolahands-about/900/1100"
              alt="TolaHands Events team styling a venue"
              fill
              className="object-cover"
              sizes="(min-width: 1024px) 40vw, 90vw"
            />
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <SectionHeading
            align="left"
            eyebrow="Our Story"
            title="Imagination meets reality"
            className="items-start text-left"
          />
          <p className="mt-6 font-sans text-base leading-relaxed text-[color:var(--ink-muted)] sm:text-lg">
            {business.description}
          </p>
          <p className="mt-4 font-sans text-base leading-relaxed text-[color:var(--ink-muted)] sm:text-lg">
            {business.descriptionExtended}
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            {targetAudience.map((audience) => (
              <span
                key={audience}
                className="rounded-full border border-[color:var(--purple-soft)] bg-[color:var(--purple-soft)]/50 px-4 py-1.5 font-sans text-xs font-medium uppercase tracking-wide text-[color:var(--purple-deep)]"
              >
                {audience}
              </span>
            ))}
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
