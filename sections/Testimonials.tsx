import { Quote } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { testimonials } from "@/lib/data";

export function Testimonials() {
  return (
    <Section id="testimonials" className="bg-[color:var(--purple-soft)]/30">
      <SectionHeading eyebrow="Kind Words" title="Testimonials" />

      <div className="mt-14 grid gap-6 sm:grid-cols-2">
        {testimonials.map((testimonial, index) => (
          <Reveal key={testimonial.name} delay={(index % 2) * 0.1}>
            <Card className="flex h-full flex-col gap-4">
              <Quote className="text-[color:var(--purple)]" size={24} />
              <p className="font-serif text-lg leading-relaxed text-[color:var(--ink)]">
                “{testimonial.quote}”
              </p>
              <p className="mt-auto font-sans text-sm font-medium text-[color:var(--purple-deep)]">
                {testimonial.name} · {testimonial.meta}
              </p>
            </Card>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
