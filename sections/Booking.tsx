"use client";

import { useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import { bookingExperienceOptions, budgetRanges, eventTypes, guestSizes } from "@/lib/data";
import { waLink } from "@/lib/utils";
import { todayInLagos } from "@/lib/validation";
import type { BookingFormData } from "@/types";

const initialState: BookingFormData = {
  name: "",
  phone: "",
  eventType: "",
  eventDate: "",
  eventTheme: "",
  guestSize: "",
  budget: "",
  additionalInfo: "",
  offersOptIn: false,
};

type Status = "idle" | "submitting" | "success" | "error";

const DEFAULT_INTRO =
  "Tell us about your event and the experience you have in mind, and we'll get back to you with a tailored plan. You can also reach us directly by phone or WhatsApp.";

export type BookingContact = { phones: string[]; whatsappIntl: string; deposit: string };

export function Booking({ intro = DEFAULT_INTRO, contact }: { intro?: string; contact: BookingContact }) {
  const [form, setForm] = useState<BookingFormData>(initialState);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function update<K extends keyof BookingFormData>(key: K, value: BookingFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const website = String(new FormData(e.currentTarget).get("website") ?? "");
    setStatus("submitting");
    setErrorMessage("");
    setFieldErrors({});

    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, website }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFieldErrors(data.fieldErrors ?? {});
        throw new Error(data.error ?? "Something went wrong.");
      }

      setStatus("success");
      setForm(initialState);
    } catch (error) {
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong.");
    }
  }

  const whatsappMessage = `Hello TolaHands Events, I'd like to book an event.\nName: ${form.name || "—"}\nEvent type: ${form.eventType || "—"}\nEvent date: ${form.eventDate || "—"}`;

  return (
    <Section id="booking">
      <SectionHeading
        eyebrow="Let's Plan Together"
        title="Book Your Event"
        description={intro}
      />

      <div className="mt-12 grid gap-10 lg:grid-cols-5">
        <Reveal className="lg:col-span-3">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Honeypot: hidden from people, often filled in by spam bots. */}
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
              <label htmlFor="booking-website">Website</label>
              <input id="booking-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="name"
                label="Name"
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Your full name"
                autoComplete="name"
                error={fieldErrors.name}
              />
              <TextField
                id="phone"
                label="Phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="080..."
                autoComplete="tel"
                error={fieldErrors.phone}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                id="eventType"
                label="Event Type"
                required
                options={eventTypes}
                value={form.eventType}
                onChange={(e) => update("eventType", e.target.value as BookingFormData["eventType"])}
                error={fieldErrors.eventType}
              />
              <TextField
                id="eventDate"
                label="Event Date"
                type="date"
                required
                value={form.eventDate}
                onChange={(e) => update("eventDate", e.target.value)}
                min={todayInLagos()}
                suppressHydrationWarning
                error={fieldErrors.eventDate}
              />
            </div>

            <SelectField
              id="eventTheme"
              label="Event Experience"
              options={bookingExperienceOptions}
              placeholder="Choose the feel of your event (optional)"
              value={form.eventTheme}
              onChange={(e) => update("eventTheme", e.target.value)}
              hint="Not every event is defined by colours: choose the atmosphere you want your guests to feel."
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                id="guestSize"
                label="Guest Size"
                required
                options={guestSizes}
                value={form.guestSize}
                onChange={(e) => update("guestSize", e.target.value as BookingFormData["guestSize"])}
              />
              <SelectField
                id="budget"
                label="Budget"
                required
                options={budgetRanges}
                value={form.budget}
                onChange={(e) => update("budget", e.target.value as BookingFormData["budget"])}
              />
            </div>

            <TextAreaField
              id="additionalInfo"
              label="Additional Information"
              value={form.additionalInfo}
              onChange={(e) => update("additionalInfo", e.target.value)}
              placeholder="Tell us more about your vision: the mood, the setting, any colours or details you love..."
            />

            <label htmlFor="offersOptIn" className="flex cursor-pointer items-start gap-3 font-sans text-sm text-[color:var(--ink-muted)]">
              <input
                id="offersOptIn"
                type="checkbox"
                checked={form.offersOptIn}
                onChange={(e) => update("offersOptIn", e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[color:var(--purple)]"
              />
              <span>
                Send me occasional offers and seasonal packages on WhatsApp. You can reply STOP at any time. See our{" "}
                <a href="/privacy" target="_blank" className="text-[color:var(--purple)] underline">
                  privacy policy
                </a>
                .
              </span>
            </label>

            <Button type="submit" className="mt-2 self-start" disabled={status === "submitting"}>
              {status === "submitting" ? "Sending..." : "Submit Booking Request"}
            </Button>

            {status === "success" && (
              <p role="status" className="font-sans text-sm text-[color:var(--purple)]">
                Thank you! Your booking request has been received. We&rsquo;ll be in touch shortly to
                confirm details and share a secure payment link for your deposit.
              </p>
            )}
            {status === "error" && (
              <p role="alert" className="font-sans text-sm text-red-600">{errorMessage}</p>
            )}
          </form>
        </Reveal>

        <Reveal delay={0.15} className="lg:col-span-2">
          <div className="flex h-full flex-col gap-6 rounded-3xl bg-[color:var(--purple-soft)]/40 p-8">
            <div>
              <h3 className="font-serif text-xl text-[color:var(--purple-deep)]">
                Prefer to talk it through?
              </h3>
              <p className="mt-2 font-sans text-sm text-[color:var(--ink-muted)]">
                Reach us directly and we&rsquo;ll walk you through availability, pricing, and design ideas.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                href={waLink(contact.whatsappIntl, whatsappMessage)}
                external
                variant="solid"
                className="!bg-[#25D366] hover:!bg-[#1ebe57]"
              >
                Chat on WhatsApp
              </Button>
              {contact.phones.map((number) => (
                <Button key={number} href={`tel:${number}`} variant="outline">
                  Call {number}
                </Button>
              ))}
            </div>

            <div className="mt-auto rounded-2xl bg-white p-5">
              <p className="font-sans text-xs font-medium uppercase tracking-wide text-[color:var(--purple)]">
                Deposit Policy
              </p>
              <p className="mt-2 font-sans text-sm text-[color:var(--ink-muted)]">
                {contact.deposit} Payment links are shared via Paystack or Flutterwave once your
                event details are confirmed.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
