import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { getApprovedTestimonials, getPublishedGallery, getServices, getSiteContent } from "@/lib/content";
import { bookingHref, reviewHref } from "@/lib/data";
import { About } from "@/sections/About";
import { Gallery } from "@/sections/Gallery";
import { Hero } from "@/sections/Hero";
import { Services } from "@/sections/Services";
import { Testimonials } from "@/sections/Testimonials";

// Re-check the database at most every 5 minutes; admin changes refresh it immediately.
export const revalidate = 300;

export default async function Home() {
  const [content, gallery, testimonials, services] = await Promise.all([
    getSiteContent(),
    getPublishedGallery(),
    getApprovedTestimonials(),
    getServices(),
  ]);

  return (
    <>
      <Hero intro={content["home.intro"]} />
      <About story={content["about.story"]} storyMore={content["about.story_more"]} teaser />
      <Services intro={content["services.intro"]} services={services} teaser />
      <Gallery data={gallery} />
      <Testimonials testimonials={testimonials} />
      <Section>
        <div className="flex flex-col items-center gap-6 rounded-3xl bg-[color:var(--purple-deep)] px-8 py-14 text-center text-white">
          <span className="font-sans text-xs font-medium uppercase tracking-[0.3em] text-[color:var(--gold)]">
            Let&rsquo;s plan together
          </span>
          <h2 className="max-w-2xl font-serif text-4xl sm:text-5xl">Tell us about the celebration you&rsquo;re imagining</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button href={bookingHref} className="!bg-[color:var(--gold)] !text-[color:var(--purple-deep)] hover:!bg-white">
              Book Your Event <ArrowRight size={16} />
            </Button>
            <Button href={reviewHref} variant="outline-light">
              Leave a Review
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}
