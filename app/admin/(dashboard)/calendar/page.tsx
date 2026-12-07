import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { BookingStatusBadge, bookingStatusStyles } from "@/components/admin/BookingStatusBadge";
import { getBookingsBetween } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { addMonths, isoDate, monthGrid, monthLabel, monthParam, parseMonth, WEEKDAYS } from "@/lib/calendar";
import { cn } from "@/lib/utils";
import { todayInLagos } from "@/lib/validation";
import type { BookingRow, BookingStatus } from "@/types/database";

export const metadata: Metadata = { title: "Calendar" };

const VIEWS = {
  active: { label: "All active", statuses: ["new", "contacted", "confirmed", "completed"] as BookingStatus[] },
  confirmed: { label: "Confirmed only", statuses: ["confirmed", "completed"] as BookingStatus[] },
};
type View = keyof typeof VIEWS;

const MAX_PER_DAY = 3;
const dayLong = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function bookingLink(booking: BookingRow) {
  return `/admin/bookings?status=all#booking-${booking.id}`;
}

export default async function AdminCalendarPage({ searchParams }: PageProps<"/admin/calendar">) {
  await requireAdmin();
  const params = await searchParams;
  const today = todayInLagos();
  const current = { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) };
  const month = parseMonth(params.month, current);
  const view: View = params.show === "confirmed" ? "confirmed" : "active";

  const weeks = monthGrid(month);
  const monthStart = `${monthParam(month)}-01`;
  const monthEnd = isoDate(new Date(Date.UTC(month.year, month.month, 0)));
  const bookings = await getBookingsBetween(weeks[0][0], weeks.at(-1)![6], VIEWS[view].statuses);

  const byDay = new Map<string, BookingRow[]>();
  for (const booking of bookings) byDay.set(booking.event_date, [...(byDay.get(booking.event_date) ?? []), booking]);
  const inMonth = bookings.filter((b) => b.event_date >= monthStart && b.event_date <= monthEnd);
  const confirmedCount = inMonth.filter((b) => b.status === "confirmed" || b.status === "completed").length;
  const agendaDays = [...new Set(inMonth.map((b) => b.event_date))];

  const href = (m = month, v = view) => `/admin/calendar?month=${monthParam(m)}${v === "confirmed" ? "&show=confirmed" : ""}`;
  const isCurrentMonth = month.year === current.year && month.month === current.month;

  return (
    <div className="flex flex-col gap-6">
      <AdminHeading
        title="Calendar"
        description="Events from booking requests, placed on their event dates. Cancelled bookings are left out. Select an event to open its booking."
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Link href={href(addMonths(month, -1))} aria-label="Previous month" className="flex h-10 w-10 items-center justify-center rounded-full border border-[color:var(--border-soft)] bg-white hover:border-[color:var(--purple)]">
            <ChevronLeft size={18} />
          </Link>
          <h2 className="min-w-44 text-center font-serif text-2xl text-[color:var(--purple-deep)]" aria-live="polite">
            {monthLabel(month)}
          </h2>
          <Link href={href(addMonths(month, 1))} aria-label="Next month" className="flex h-10 w-10 items-center justify-center rounded-full border border-[color:var(--border-soft)] bg-white hover:border-[color:var(--purple)]">
            <ChevronRight size={18} />
          </Link>
        </div>
        {!isCurrentMonth && (
          <Link href={href(current)} className="rounded-full border border-[color:var(--border-soft)] bg-white px-4 py-2 font-sans text-sm hover:border-[color:var(--purple)]">
            This month
          </Link>
        )}
        <div className="ml-auto flex gap-1 rounded-full border border-[color:var(--border-soft)] bg-white p-1" role="group" aria-label="Which bookings to show">
          {(Object.keys(VIEWS) as View[]).map((key) => (
            <Link
              key={key}
              href={href(month, key)}
              aria-pressed={view === key}
              className={cn(
                "rounded-full px-4 py-1.5 font-sans text-sm transition-colors",
                view === key ? "bg-[color:var(--purple)] text-white" : "text-[color:var(--ink)] hover:bg-[color:var(--purple-soft)]",
              )}
            >
              {VIEWS[key].label}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-sans text-xs text-[color:var(--ink-muted)]">
        <span>
          {inMonth.length} event{inMonth.length === 1 ? "" : "s"} this month · {confirmedCount} confirmed
        </span>
        <span className="flex flex-wrap items-center gap-2" aria-label="Colour key">
          {VIEWS[view].statuses.map((status) => (
            <BookingStatusBadge key={status} status={status} />
          ))}
        </span>
      </div>

      {/* Month grid (tablet and desktop) */}
      <div className="hidden overflow-hidden rounded-2xl border border-[color:var(--border-soft)] bg-white md:block">
        <div className="grid grid-cols-7 border-b border-[color:var(--border-soft)] bg-[color:var(--purple-soft)]/30">
          {WEEKDAYS.map((day) => (
            <div key={day} className="px-3 py-2 font-sans text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--ink-muted)]">
              {day}
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} className="grid grid-cols-7 border-b border-[color:var(--border-soft)] last:border-b-0">
            {week.map((date) => {
              const events = byDay.get(date) ?? [];
              const outside = !date.startsWith(monthParam(month));
              const isToday = date === today;
              const isPast = date < today;
              return (
                <div
                  key={date}
                  className={cn(
                    "flex min-h-28 min-w-0 flex-col gap-1 border-r border-[color:var(--border-soft)] p-1.5 last:border-r-0",
                    outside && "bg-[color:var(--background)]",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center self-end rounded-full font-sans text-sm tabular-nums",
                      isToday ? "bg-[color:var(--purple)] font-medium text-white" : outside || isPast ? "text-[color:var(--ink-muted)]/60" : "text-[color:var(--ink)]",
                    )}
                    aria-label={isToday ? "Today" : undefined}
                  >
                    {Number(date.slice(8))}
                  </span>
                  {events.slice(0, MAX_PER_DAY).map((booking) => (
                    <Link
                      key={booking.id}
                      href={bookingLink(booking)}
                      title={`${booking.name} · ${booking.event_type} (${booking.status})`}
                      className={cn("truncate rounded-md px-1.5 py-1 font-sans text-xs leading-tight hover:ring-1 hover:ring-[color:var(--purple)]", bookingStatusStyles[booking.status], outside && "opacity-60")}
                    >
                      <span className="font-medium">{booking.name}</span>
                      <span className="opacity-75"> · {booking.event_type}</span>
                    </Link>
                  ))}
                  {events.length > MAX_PER_DAY && (
                    <Link href={`/admin/bookings?status=all#booking-${events[MAX_PER_DAY].id}`} className="px-1.5 font-sans text-xs text-[color:var(--purple)] hover:underline">
                      +{events.length - MAX_PER_DAY} more
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Agenda (all screen sizes) */}
      <section aria-labelledby="agenda-title" className="flex flex-col gap-3">
        <h2 id="agenda-title" className="font-serif text-2xl text-[color:var(--purple-deep)]">
          Events in {monthLabel(month)}
        </h2>
        {agendaDays.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[color:var(--border-soft)] bg-white px-6 py-12 text-center">
            <CalendarDays className="text-[color:var(--purple)]" size={26} />
            <p className="max-w-sm font-sans text-sm text-[color:var(--ink-muted)]">
              No {view === "confirmed" ? "confirmed " : ""}events this month. Booking requests appear here on their event date.
            </p>
          </div>
        ) : (
          <ol className="flex flex-col gap-3">
            {agendaDays.map((date) => (
              <li key={date} className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-4">
                <p className={cn("font-sans text-sm font-medium", date === today ? "text-[color:var(--purple)]" : "text-[color:var(--ink)]")}>
                  {dayLong.format(new Date(`${date}T00:00:00Z`))}
                  {date === today && " · Today"}
                </p>
                <ul className="mt-2 flex flex-col divide-y divide-[color:var(--border-soft)]">
                  {byDay.get(date)!.map((booking) => (
                    <li key={booking.id}>
                      <Link href={bookingLink(booking)} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 hover:text-[color:var(--purple)]">
                        <span className="font-sans text-sm font-medium">{booking.name}</span>
                        <BookingStatusBadge status={booking.status} />
                        <span className="font-sans text-sm text-[color:var(--ink-muted)]">
                          {[booking.event_type, booking.event_experience, booking.guest_size && `${booking.guest_size} guests`].filter(Boolean).join(" · ")}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
