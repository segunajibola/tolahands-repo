import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { bookingHref, eventExperiences } from "@/lib/data";

/** The event experiences TolaHands designs: defined by feeling and atmosphere, not just colour. */
export function Experiences() {
  return (
    <Section id="experiences">
      <SectionHeading
        eyebrow="Event Experiences"
        title="Designed around a feeling"
        description="Every celebration has its own character. Some are defined by a colour story; many more by a concept, an atmosphere or the way you want your guests to feel. These are a few of the experiences we create, and every one is tailored to you."
      />

      <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-[color:var(--border-soft)] bg-[color:var(--border-soft)] sm:grid-cols-2 lg:grid-cols-3">
        {eventExperiences.map((experience, index) => (
          <Reveal key={experience.name} delay={index * 0.05} className="bg-[color:var(--surface)]">
            <div className="flex h-full flex-col gap-3 p-8">
              <span className="font-sans text-xs tabular-nums tracking-[0.3em] text-[color:var(--gold)]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="font-serif text-2xl text-[color:var(--purple-deep)]">{experience.name}</h3>
              <p className="font-sans text-sm leading-relaxed text-[color:var(--ink-muted)]">{experience.description}</p>
            </div>
          </Reveal>
        ))}
        <Reveal delay={0.25} className="bg-[color:var(--purple-deep)]">
          <div className="flex h-full flex-col justify-center gap-4 p-8 text-white">
            <h3 className="font-serif text-2xl">Your own vision</h3>
            <p className="font-sans text-sm leading-relaxed text-white/75">
              Have something different in mind? Tell us the mood you&rsquo;re imagining and we&rsquo;ll design it with you.
            </p>
            <Button href={bookingHref} variant="outline-light" className="self-start">
              Start planning
            </Button>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
