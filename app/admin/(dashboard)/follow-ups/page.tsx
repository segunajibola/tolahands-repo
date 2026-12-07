import type { Metadata } from "next";
import { Gift, HeartHandshake, PartyPopper } from "lucide-react";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { FollowupItem } from "@/components/admin/FollowupItem";
import { FollowupTemplatesForm } from "@/components/admin/FollowupTemplatesForm";
import { getFollowups, getFollowupTemplates } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { reviewHref } from "@/lib/data";
import { publicEnv } from "@/lib/env";
import { daysBetween, THANK_YOU_WINDOW_DAYS } from "@/lib/followups";
import { toWhatsAppNumber, waLink } from "@/lib/utils";
import { fillFollowup } from "@/lib/whatsapp-templates";

export const metadata: Metadata = { title: "Follow-ups" };

const dateLong = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dateShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const formatDate = (iso: string) => dateLong.format(new Date(`${iso}T00:00:00Z`));

function anniversaryBadge(daysAway: number) {
  if (daysAway === 0) return { text: "Today", tone: "soon" as const };
  if (daysAway === 1) return { text: "Tomorrow", tone: "soon" as const };
  if (daysAway < 0) return { text: `${-daysAway} day${daysAway === -1 ? "" : "s"} ago`, tone: "late" as const };
  return { text: `In ${daysAway} days`, tone: daysAway <= 7 ? ("soon" as const) : ("neutral" as const) };
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 font-sans text-sm text-[color:var(--ink-muted)]">{children}</p>;
}

export default async function AdminFollowupsPage() {
  await requireAdmin();
  const [{ today, thankYous, recentlyThanked, anniversaries }, templates] = await Promise.all([getFollowups(), getFollowupTemplates()]);
  const reviewLink = `${publicEnv.siteUrl}${reviewHref}`;

  return (
    <div className="flex flex-col gap-8">
      <AdminHeading
        title="Follow-ups"
        description="Thank-you and anniversary messages to send from your own WhatsApp. Tap the green button to open the chat with the message ready, send it, then mark it as sent. Free, with no WhatsApp charges."
      />

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
        <h2 className="flex items-center gap-2 font-serif text-xl text-[color:var(--purple-deep)]">
          <HeartHandshake size={20} className="text-[color:var(--purple)]" /> Thank-you messages
          {thankYous.length > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-sans text-xs text-amber-900">{thankYous.length} to send</span>}
        </h2>
        <p className="mt-1 font-sans text-sm text-[color:var(--ink-muted)]">
          Confirmed or completed events from the last {THANK_YOU_WINDOW_DAYS} days. The message includes your review link.
        </p>
        {thankYous.length === 0 ? (
          <Empty>All caught up. Customers appear here the day after their event.</Empty>
        ) : (
          <ul className="mt-2 divide-y divide-[color:var(--border-soft)]">
            {thankYous.map((booking) => {
              const ago = daysBetween(booking.event_date, today);
              const message = fillFollowup(templates.thankYou, { name: booking.name, event: booking.event_type, date: formatDate(booking.event_date), reviewLink });
              return (
                <li key={booking.id}>
                  <FollowupItem
                    bookingId={booking.id}
                    kind="thank_you"
                    name={booking.name}
                    details={`${booking.event_type} · ${formatDate(booking.event_date)} · ${booking.phone}`}
                    badge={{ text: ago === 1 ? "Yesterday" : `${ago} days ago`, tone: ago > 14 ? "late" : "neutral" }}
                    whatsappHref={waLink(toWhatsAppNumber(booking.phone), message)}
                  />
                </li>
              );
            })}
          </ul>
        )}

        {recentlyThanked.length > 0 && (
          <details className="mt-3 border-t border-[color:var(--border-soft)] pt-3">
            <summary className="cursor-pointer font-sans text-sm text-[color:var(--ink-muted)]">Sent in the last 30 days ({recentlyThanked.length})</summary>
            <ul className="mt-2 divide-y divide-[color:var(--border-soft)]">
              {recentlyThanked.map((booking) => (
                <li key={booking.id}>
                  <FollowupItem
                    bookingId={booking.id}
                    kind="thank_you"
                    name={booking.name}
                    details={`${booking.event_type} · ${formatDate(booking.event_date)}`}
                    whatsappHref=""
                    done
                    doneLabel={`Sent ${dateShort.format(new Date(booking.thanked_at!))}`}
                  />
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
        <h2 className="flex items-center gap-2 font-serif text-xl text-[color:var(--purple-deep)]">
          <PartyPopper size={20} className="text-[color:var(--purple)]" /> Anniversaries
          {anniversaries.length > 0 && (
            <span className="rounded-full bg-[color:var(--purple-soft)] px-2 py-0.5 font-sans text-xs text-[color:var(--purple-deep)]">{anniversaries.length} coming up</span>
          )}
        </h2>
        <p className="mt-1 font-sans text-sm text-[color:var(--ink-muted)]">
          Past customers whose event date comes round again in the next 30 days. A warm message is a great way to win the next booking.
        </p>
        {anniversaries.length === 0 ? (
          <Empty>No anniversaries in the next 30 days.</Empty>
        ) : (
          <ul className="mt-2 divide-y divide-[color:var(--border-soft)]">
            {anniversaries.map(({ booking, date, year, years, daysAway }) => {
              const message = fillFollowup(templates.anniversary, { name: booking.name, event: booking.event_type, date: formatDate(booking.event_date), years, reviewLink });
              return (
                <li key={`${booking.id}-${year}`}>
                  <FollowupItem
                    bookingId={booking.id}
                    kind="anniversary"
                    year={year}
                    name={booking.name}
                    details={`${years} year${years === 1 ? "" : "s"} since their ${booking.event_type.toLowerCase()} · ${dateShort.format(new Date(`${date}T00:00:00Z`))}`}
                    badge={anniversaryBadge(daysAway)}
                    whatsappHref={waLink(toWhatsAppNumber(booking.phone), message)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
        <h2 className="flex items-center gap-2 font-serif text-xl text-[color:var(--purple-deep)]">
          <Gift size={20} className="text-[color:var(--purple)]" /> Message wording
        </h2>
        <div className="mt-3">
          <FollowupTemplatesForm thankYou={templates.thankYou} anniversary={templates.anniversary} />
        </div>
      </section>
    </div>
  );
}
