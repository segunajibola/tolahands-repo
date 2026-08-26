import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { team, yearsOfExperience } from "@/lib/data";

export function Team() {
  return (
    <Section id="team">
      <SectionHeading
        eyebrow="Meet The Team"
        title="Designers & Team"
        description={`${yearsOfExperience}+ years of experience bringing imagination to reality.`}
      />

      <div className="mt-14 grid gap-6 sm:grid-cols-3">
        {team.map((member, index) => (
          <Reveal key={member.name} delay={index * 0.1}>
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[color:var(--purple-soft)] font-serif text-3xl text-[color:var(--purple-deep)]">
                {member.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </div>
              <div>
                <h3 className="font-serif text-xl text-[color:var(--purple-deep)]">
                  {member.name}
                </h3>
                <p className="font-sans text-sm uppercase tracking-wide text-[color:var(--ink-muted)]">
                  {member.role}
                </p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
