import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getBusinessSettings } from "@/lib/content";
import { business } from "@/lib/data";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${business.name} collects, uses and protects your personal information.`,
};

/** Update this when the policy changes. */
const LAST_UPDATED = "7 December 2026";

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-10 font-serif text-2xl text-[color:var(--purple-deep)] first:mt-0">{children}</h2>;
}

export default async function PrivacyPage() {
  const settings = await getBusinessSettings();
  const phone = settings.phones[0];

  return (
    <>
      <PageHeader eyebrow="Your Information" title="Privacy Policy" description={`Last updated ${LAST_UPDATED}`} />
      <Section className="!pt-10 sm:!pt-14" containerClassName="max-w-3xl">
        <div className="font-sans text-base leading-relaxed text-[color:var(--ink)] [&_li]:mt-2 [&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6">
          <p className="!mt-0">
            {business.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) plans and decorates events in Lagos, Nigeria. This policy explains what personal
            information we collect through this website and WhatsApp, why we collect it, and the choices you have. We handle your information in line
            with the Nigeria Data Protection Act 2023.
          </p>

          <H2>Information we collect</H2>
          <ul>
            <li>
              <strong>Booking requests:</strong> your name, phone number, event type and date, preferred experience, guest numbers, budget range and
              anything you write in the message box.
            </li>
            <li>
              <strong>Reviews:</strong> your name, event type and year, your review and rating, and a photo if you choose to add one.
            </li>
            <li>
              <strong>Offers on WhatsApp:</strong> if you tick &ldquo;Send me occasional offers&rdquo; on the booking form, or tell us you&rsquo;d
              like to receive offers, we keep your name and WhatsApp number on our offers list.
            </li>
            <li>
              <strong>WhatsApp messages:</strong> when we message you on WhatsApp, we receive delivery information (sent, delivered, read) and any
              replies you send.
            </li>
            <li>
              <strong>Technical information:</strong> like most websites, our hosting provider briefly processes your IP address and browser details
              to deliver pages and protect the site from abuse. We don&rsquo;t use advertising or analytics trackers.
            </li>
          </ul>

          <H2>How we use it</H2>
          <ul>
            <li>To respond to your booking request, prepare quotes, plan and deliver your event, and arrange deposits and payments.</li>
            <li>To send you a thank-you message after your event, ask for a review, and wish you a happy anniversary of your event.</li>
            <li>To publish your review on our website, but only after our team approves it. We show your name, not your phone number.</li>
            <li>To send you seasonal offers on WhatsApp, only if you agreed to receive them.</li>
            <li>To keep the website secure and prevent spam.</li>
          </ul>
          <p>
            Our legal bases are your consent (offers, review photos), taking steps you ask for before and under a contract (bookings), and our
            legitimate interest in running and protecting our business.
          </p>

          <H2>Offers and how to stop them</H2>
          <p>
            Offers are optional. You can stop them at any time by replying <strong>STOP</strong> to any offer message, by tapping &ldquo;Stop
            promotions&rdquo; where shown, or by contacting us. We&rsquo;ll remove you from the list straight away. Stopping offers doesn&rsquo;t
            affect messages about a booking you&rsquo;ve made.
          </p>

          <H2>Who we share it with</H2>
          <p>We never sell your information. We share it only with services that help us run the website and talk to you:</p>
          <ul>
            <li>
              <strong>Supabase</strong>, which stores booking requests, reviews, photos and our offers list on secure servers in the European Union.
            </li>
            <li>
              <strong>Vercel</strong>, which hosts this website.
            </li>
            <li>
              <strong>Meta (WhatsApp)</strong>, which delivers WhatsApp messages between you and us. See{" "}
              <a href="https://www.whatsapp.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-[color:var(--purple)] underline">
                WhatsApp&rsquo;s privacy policy
              </a>
              .
            </li>
            <li>
              <strong>Google Maps</strong>, which shows the map on our Contact page and may set its own cookies.
            </li>
            <li>
              <strong>Payment providers</strong> (Paystack or Flutterwave), when you pay a deposit through a payment link.
            </li>
          </ul>
          <p>
            Some of these providers process data outside Nigeria. Where that happens, we rely on their contractual and security safeguards to protect
            it. We may also disclose information if the law requires it.
          </p>

          <H2>How long we keep it</H2>
          <ul>
            <li>Booking records: up to 3 years after your event, so we can help with repeat bookings and anniversaries, then deleted.</li>
            <li>Reviews: for as long as they are shown on the website, or until you ask us to remove them.</li>
            <li>Offers list: until you unsubscribe, or after 2 years without any booking or contact from you.</li>
          </ul>

          <H2>Cookies</H2>
          <p>
            This website doesn&rsquo;t use cookies to track visitors. Our staff admin area uses essential cookies to keep the team signed in. The
            embedded Google map may set its own cookies.
          </p>

          <H2>Your rights</H2>
          <p>You can ask us to:</p>
          <ul>
            <li>tell you what information we hold about you and give you a copy;</li>
            <li>correct anything that&rsquo;s wrong;</li>
            <li>delete your information, or remove your review;</li>
            <li>stop sending you offers, or withdraw any consent you gave.</li>
          </ul>
          <p>
            We&rsquo;ll respond within 30 days. If you&rsquo;re unhappy with how we handle your information, you can complain to the Nigeria Data
            Protection Commission (ndpc.gov.ng).
          </p>

          <H2>Security</H2>
          <p>
            Your information is stored with access limited to our team, protected by individual logins and database security rules. Data is
            encrypted in transit. No system is perfectly secure, but we take reasonable steps to protect what you share with us.
          </p>

          <H2>Children</H2>
          <p>Our services are for adults planning events. We don&rsquo;t knowingly collect information from children under 18.</p>

          <H2>Changes to this policy</H2>
          <p>If we change this policy, we&rsquo;ll update it here and change the date at the top.</p>

          <H2>Contact us</H2>
          <p>
            {business.name}, {settings.address}
            <br />
            Email:{" "}
            <a href={`mailto:${settings.email}`} className="text-[color:var(--purple)] underline">
              {settings.email}
            </a>
            {phone && (
              <>
                <br />
                Phone / WhatsApp:{" "}
                <a href={`tel:${phone}`} className="text-[color:var(--purple)] underline">
                  {phone}
                </a>
              </>
            )}
          </p>
          <p>
            <Link href="/contact" className="text-[color:var(--purple)] underline">
              Contact page
            </Link>
          </p>
        </div>
      </Section>
    </>
  );
}
