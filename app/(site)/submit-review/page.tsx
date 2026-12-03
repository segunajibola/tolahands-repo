import type { Metadata } from "next";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { business } from "@/lib/data";

export const metadata: Metadata = {
  title: "Leave a Review",
  description: `Celebrated with ${business.name}? Share your experience.`,
  openGraph: {
    title: `Leave a review for ${business.name}`,
    description: "Tell us about your event. Your review will appear on our website once approved.",
  },
};

export default function SubmitReviewPage() {
  return (
    <>
      <PageHeader
        eyebrow="Share Your Experience"
        title="Leave a Review"
        description="Thank you for celebrating with us. Your words help other families and couples plan with confidence. Reviews appear on our website once our team has approved them."
      />
      <Section className="!pt-10 sm:!pt-14" containerClassName="max-w-2xl">
        <ReviewForm />
      </Section>
    </>
  );
}
