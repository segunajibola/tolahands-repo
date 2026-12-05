import { ArrowRight } from "lucide-react";
import { ClickableImage } from "@/components/gallery/ClickableImage";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { business, targetAudience } from "@/lib/data";
import { blurFor } from "@/lib/image-placeholders";

export function About({
  story = business.description,
  storyMore = business.descriptionExtended,
  teaser = false,
}: {
  story?: string;
  storyMore?: string;
  /** Homepage version: links through to the full About page. */
  teaser?: boolean;
}) {
  return (
    <Section id="about">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <ClickableImage
            src="/images/event-02.jpg"
            blurDataURL={blurFor("/images/event-02.jpg")}
            alt="TolaHands Events team styling a venue"
            sizes="(min-width: 1024px) 40vw, 90vw"
            className="aspect-4/5 w-full rounded-3xl"
          />
        </Reveal>

        <Reveal delay={0.1}>
          <SectionHeading
            align="left"
            eyebrow="Our Story"
            title="Imagination meets reality"
            className="items-start text-left"
          />
          <p className="mt-6 whitespace-pre-line font-sans text-base leading-relaxed text-[color:var(--ink-muted)] sm:text-lg">
            {story}
          </p>
          <p className="mt-4 whitespace-pre-line font-sans text-base leading-relaxed text-[color:var(--ink-muted)] sm:text-lg">
            {storyMore}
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

          {teaser && (
            <Button href="/about" variant="outline" className="mt-8">
              More about us <ArrowRight size={16} />
            </Button>
          )}
        </Reveal>
      </div>
    </Section>
  );
}
