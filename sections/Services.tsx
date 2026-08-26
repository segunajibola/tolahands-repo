import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { pricing, services, servicesIntro } from "@/lib/data";

export function Services() {
  return (
    <Section id="services" className="bg-[color:var(--purple-soft)]/30">
      <SectionHeading
        eyebrow="What We Do"
        title="Services"
        description={servicesIntro}
      />

      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service, index) => (
          <Reveal key={service.title} delay={index * 0.05}>
            <Card className="flex h-full flex-col gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--purple-soft)] text-[color:var(--purple)]">
                <Sparkles size={18} />
              </span>
              <h3 className="font-serif text-xl text-[color:var(--purple-deep)]">
                {service.title}
              </h3>
            </Card>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.2}>
        <div className="mt-12 rounded-3xl bg-[color:var(--purple-deep)] px-8 py-10 text-center text-white">
          <p className="font-serif text-2xl">
            Packages begin from {pricing.startingFrom}
          </p>
          <p className="mx-auto mt-3 max-w-2xl font-sans text-sm text-white/75 sm:text-base">
            {pricing.note}
          </p>
        </div>
      </Reveal>
    </Section>
  );
}
