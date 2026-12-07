"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, CalendarDays, MessageCircle, Phone, Trash2 } from "lucide-react";
import { BookingStatusBadge } from "@/components/admin/BookingStatusBadge";
import { FollowupItem } from "@/components/admin/FollowupItem";
import { useToast } from "@/components/admin/Toast";
import { deleteBooking, saveBookingNotes, setBookingStatus, type ActionResult } from "@/lib/actions/admin";
import { cn, toWhatsAppNumber, waLink } from "@/lib/utils";
import { fillFollowup } from "@/lib/whatsapp-templates";
import type { BookingRow } from "@/types/database";

const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const dateLong = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function daysUntil(isoDate: string) {
  const today = new Date();
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.parse(`${isoDate}T00:00:00Z`) - start) / 86_400_000);
}

function whenLabel(days: number) {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days > 1) return `In ${days} days`;
  return days === -1 ? "Yesterday" : `${-days} days ago`;
}

export function BookingCard({ booking, thankYouTemplate, reviewLink }: { booking: BookingRow; thankYouTemplate: string; reviewLink: string }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [notes, setNotes] = useState(booking.admin_notes ?? "");
  const notesChanged = notes !== (booking.admin_notes ?? "");
  const days = daysUntil(booking.event_date);
  const open = ["new", "contacted", "confirmed"].includes(booking.status);
  const happened = days < 0 && ["confirmed", "completed"].includes(booking.status);

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      try {
        notify(await action());
      } catch {
        notify({ ok: false, message: "Something went wrong. Please refresh and try again." });
      }
    });
  }

  function remove() {
    if (!window.confirm(`Delete the booking request from ${booking.name}? This can't be undone.`)) return;
    run(() => deleteBooking(booking.id));
  }

  const whatsappMessage = `Hello ${booking.name}, this is TolaHands Events following up on your ${booking.event_type.toLowerCase()} booking request for ${dateLong.format(new Date(`${booking.event_date}T00:00:00Z`))}.`;

  const details = [
    ["Event experience", booking.event_experience],
    ["Guests", booking.guest_size],
    ["Budget", booking.budget],
  ].filter((pair): pair is [string, string] => Boolean(pair[1]));

  return (
    <article id={`booking-${booking.id}`} className={cn("scroll-mt-6 rounded-2xl border bg-white p-5", booking.status === "new" ? "border-amber-200" : "border-[color:var(--border-soft)]", pending && "opacity-70")}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="font-serif text-xl text-[color:var(--purple-deep)]">{booking.name}</h2>
        <BookingStatusBadge status={booking.status} />
        {booking.marketing_opt_in && (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-sans text-xs text-emerald-800" title="Agreed to receive offers on WhatsApp">
            Offers opt-in
          </span>
        )}
        <span className="ml-auto font-sans text-xs text-[color:var(--ink-muted)]">Requested {dateTime.format(new Date(booking.created_at))}</span>
      </header>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-sans text-sm text-[color:var(--ink)]">
        <span className="font-medium">{booking.event_type}</span>
        <span className="flex items-center gap-1.5">
          <CalendarDays size={15} className="text-[color:var(--purple)]" />
          {dateLong.format(new Date(`${booking.event_date}T00:00:00Z`))}
          {open && (
            <span className={cn("rounded-full px-2 py-0.5 text-xs", days < 0 ? "bg-red-100 text-red-800" : days <= 14 ? "bg-amber-100 text-amber-900" : "bg-[color:var(--purple-soft)] text-[color:var(--purple-deep)]")}>
              {whenLabel(days)}
            </span>
          )}
        </span>
      </div>

      {details.length > 0 && (
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-sans text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="flex gap-1.5">
              <dt className="text-[color:var(--ink-muted)]">{label}:</dt>
              <dd className="text-[color:var(--ink)]">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {booking.additional_info && (
        <p className="mt-3 whitespace-pre-line rounded-xl bg-[color:var(--purple-soft)]/30 px-4 py-3 font-sans text-sm leading-relaxed text-[color:var(--ink)]">
          {booking.additional_info}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a href={`tel:${booking.phone}`} className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--border-soft)] px-4 py-2 font-sans text-sm text-[color:var(--ink)] hover:border-[color:var(--purple)]">
          <Phone size={15} /> {booking.phone}
        </a>
        <a
          href={waLink(toWhatsAppNumber(booking.phone), whatsappMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#25D366] px-4 py-2 font-sans text-sm text-[#128C7E] hover:bg-[#25D366] hover:text-white"
        >
          <MessageCircle size={15} /> WhatsApp
        </a>
        <label className="ml-auto flex items-center gap-2 font-sans text-sm text-[color:var(--ink-muted)]">
          Status
          <select
            value={booking.status}
            disabled={pending}
            onChange={(e) => run(() => setBookingStatus(booking.id, e.target.value))}
            className="rounded-full border border-[color:var(--border-soft)] bg-white px-3 py-2 text-sm text-[color:var(--ink)] outline-none focus:border-[color:var(--purple)]"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {happened && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-[color:var(--purple-soft)]/30 px-4 py-3">
          <span className="font-sans text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--ink-muted)]">Follow-up</span>
          <FollowupItem
            compact
            bookingId={booking.id}
            kind="thank_you"
            name={booking.name}
            details=""
            done={Boolean(booking.thanked_at)}
            doneLabel={booking.thanked_at ? `Thank-you sent ${dateTime.format(new Date(booking.thanked_at))}` : undefined}
            whatsappHref={waLink(
              toWhatsAppNumber(booking.phone),
              fillFollowup(thankYouTemplate, {
                name: booking.name,
                event: booking.event_type,
                date: dateLong.format(new Date(`${booking.event_date}T00:00:00Z`)),
                reviewLink,
              }),
            )}
          />
        </div>
      )}

      {booking.alert_error && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-2.5 font-sans text-xs text-red-800">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>
            The WhatsApp alert for this booking didn&rsquo;t go through{booking.alert_sent_at ? " to every team number" : ""}: {booking.alert_error}
          </span>
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2">
        <label htmlFor={`notes-${booking.id}`} className="font-sans text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--ink-muted)]">
          Team notes (only visible here)
        </label>
        <textarea
          id={`notes-${booking.id}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={2000}
          rows={2}
          placeholder="e.g. Called on Monday, sent quote, deposit due Friday..."
          className="resize-y rounded-xl border border-[color:var(--border-soft)] px-4 py-2.5 font-sans text-sm outline-none focus:border-[color:var(--purple)]"
        />
        <div className="flex items-center gap-2">
          {notesChanged && (
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => saveBookingNotes(booking.id, notes))}
              className="rounded-full bg-[color:var(--purple)] px-4 py-2 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
            >
              Save notes
            </button>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={remove}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-sm text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </div>
    </article>
  );
}
