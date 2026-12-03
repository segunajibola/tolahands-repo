import { Quote, Star } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ClickableImage } from "@/components/gallery/ClickableImage";
import type { Testimonial } from "@/types";

export function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const { quote, name, eventType, rating, photoUrl, year } = testimonial;
  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <Quote className="shrink-0 text-[color:var(--purple)]" size={24} />
        {rating ? (
          <span className="flex gap-0.5 text-[color:var(--gold)]" aria-label={`Rated ${rating} out of 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} size={15} fill={i < rating ? "currentColor" : "none"} strokeWidth={1.5} />
            ))}
          </span>
        ) : null}
      </div>
      <p className="whitespace-pre-line font-serif text-lg leading-relaxed text-[color:var(--ink)]">“{quote}”</p>
      {photoUrl && (
        <ClickableImage
          src={photoUrl}
          alt={`Event photo shared by ${name}`}
          sizes="(min-width: 640px) 240px, 60vw"
          className="aspect-[4/3] w-full max-w-60 rounded-xl"
        />
      )}
      <p className="mt-auto font-sans text-sm font-medium text-[color:var(--purple-deep)]">
        {name}
        <span className="font-normal text-[color:var(--ink-muted)]">
          {" · "}
          {eventType ? `${eventType}, ${year}` : year}
        </span>
      </p>
    </Card>
  );
}
