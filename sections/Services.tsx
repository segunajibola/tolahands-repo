import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { pricing as defaultPricing, services as defaultServices, servicesIntro } from "@/lib/data";
import type { Service } from "@/types";

export function Services({
  intro = servicesIntro,
  services = defaultServices,
  pricing = { startingFrom: defaultPricing.startingFrom, note: defaultPricing.note, deposit: defaultPricing.deposit },
  teaser = false,
}: {
  intro?: string;
  services?: Service[];
  pricing?: { startingFrom: string; note: string; deposit: string };
  /** Homepage version: links through to the full Services page. */
  teaser?: boolean;
}) {
  return (
    <Section id="services" className="bg-[color:var(--purple-soft)]/30">
      <SectionHeading eyebrow="What We Do" title="Services" description={intro} />

      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service, index) => (
          <Reveal key={service.id ?? service.title} delay={index * 0.05}>
            <Card className="flex h-full flex-col gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--purple-soft)] text-[color:var(--purple)]">
                <Sparkles size={18} />
              </span>
              <h3 className="font-serif text-xl text-[color:var(--purple-deep)]">
                {service.title}
              </h3>
              {service.description && (
                <p className="whitespace-pre-line font-sans text-sm leading-relaxed text-[color:var(--ink-muted)]">
                  {service.description}
                </p>
              )}
              {service.priceFrom && (
                <p className="mt-auto pt-2 font-sans text-sm font-medium text-[color:var(--purple)]">
                  From {service.priceFrom}
                </p>
              )}
            </Card>
          </Reveal>
        ))}
      </div>

      {teaser ? (
        <div className="mt-12 flex justify-center">
          <Button href="/services" variant="outline">
            Explore our services <ArrowRight size={16} />
          </Button>
        </div>
      ) : (
        <Reveal delay={0.2}>
          <div className="mt-12 rounded-3xl bg-[color:var(--purple-deep)] px-8 py-10 text-center text-white">
            <p className="font-serif text-2xl">Packages begin from {pricing.startingFrom}</p>
            <p className="mx-auto mt-3 max-w-2xl whitespace-pre-line font-sans text-sm text-white/75 sm:text-base">
              {pricing.note}
            </p>
            <p className="mx-auto mt-3 max-w-2xl font-sans text-xs text-white/60 sm:text-sm">{pricing.deposit}</p>
          </div>
        </Reveal>
      )}
    </Section>
  );
}
