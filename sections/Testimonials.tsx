import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TestimonialCard } from "@/components/reviews/TestimonialCard";
import { reviewHref } from "@/lib/data";
import type { Testimonial } from "@/types";

/** Homepage preview: the newest approved testimonials. */
export function Testimonials({ testimonials, limit = 4 }: { testimonials: Testimonial[]; limit?: number }) {
  const latest = testimonials.slice(0, limit);
  return (
    <Section id="testimonials" className="bg-[color:var(--purple-soft)]/30">
      <SectionHeading eyebrow="Kind Words" title="Testimonials" />

      {latest.length > 0 ? (
        <div className="mt-14 grid gap-6 sm:grid-cols-2">
          {latest.map((testimonial, index) => (
            <Reveal key={testimonial.id} delay={(index % 2) * 0.1}>
              <TestimonialCard testimonial={testimonial} />
            </Reveal>
          ))}
        </div>
      ) : (
        <p className="mt-10 text-center font-sans text-sm text-[color:var(--ink-muted)]">
          Be the first to share your experience.
        </p>
      )}

      <div className="mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {testimonials.length > 0 && (
          <Button href="/testimonials" variant="outline">
            Read all reviews <ArrowRight size={16} />
          </Button>
        )}
        <Button href={reviewHref}>Leave a Review</Button>
      </div>
    </Section>
  );
}
