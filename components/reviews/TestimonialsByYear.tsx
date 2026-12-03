import { MessageSquareHeart } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { TestimonialCard } from "@/components/reviews/TestimonialCard";
import { reviewHref } from "@/lib/data";
import type { Testimonial } from "@/types";

/** Approved testimonials grouped by year, newest year first. */
export function TestimonialsByYear({ groups }: { groups: { year: number; items: Testimonial[] }[] }) {
  if (!groups.length) {
    return (
      <div className="mt-14 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-[color:var(--border-soft)] px-6 py-16 text-center">
        <MessageSquareHeart className="text-[color:var(--purple)]" size={28} />
        <p className="max-w-sm font-sans text-sm text-[color:var(--ink-muted)]">
          No reviews to show yet. Celebrated with us? We&rsquo;d love to hear about it.
        </p>
        <Button href={reviewHref} variant="outline">
          Leave a Review
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-14 flex flex-col gap-16">
      {groups.map(({ year, items }) => (
        <section key={year} aria-labelledby={`reviews-${year}`}>
          <div className="flex items-center gap-4">
            <h2 id={`reviews-${year}`} className="font-serif text-3xl text-[color:var(--purple-deep)]">
              {year}
            </h2>
            <span className="h-px flex-1 bg-[color:var(--border-soft)]" />
            <span className="font-sans text-xs uppercase tracking-[0.2em] text-[color:var(--ink-muted)]">
              {items.length} review{items.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {items.map((testimonial, index) => (
              <Reveal key={testimonial.id} delay={(index % 2) * 0.08}>
                <TestimonialCard testimonial={testimonial} />
              </Reveal>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
