import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { TestimonialsByYear } from "@/components/reviews/TestimonialsByYear";
import { getApprovedTestimonials, groupByYear } from "@/lib/content";
import { reviewHref } from "@/lib/data";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Testimonials",
  description: "What couples, families and companies say about celebrating with TolaHands Events.",
};

export default async function TestimonialsPage() {
  const testimonials = await getApprovedTestimonials();
  return (
    <>
      <PageHeader
        eyebrow="Kind Words"
        title="Testimonials"
        description="Reviews from the people whose celebrations we've had the joy of designing, newest first."
      >
        <Button href={reviewHref} className="mt-2">
          Leave a Review
        </Button>
      </PageHeader>
      <Section className="!pt-4 sm:!pt-8">
        <TestimonialsByYear groups={groupByYear(testimonials)} />
      </Section>
    </>
  );
}
