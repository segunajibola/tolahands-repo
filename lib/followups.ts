/**
 * Which customers are due a manual thank-you or anniversary message.
 * Dates are plain YYYY-MM-DD strings, handled in UTC (see lib/calendar.ts).
 */
import type { BookingRow, BookingStatus } from "@/types/database";

/** Bookings that actually went ahead. */
export const HAPPENED: BookingStatus[] = ["confirmed", "completed"];
/** Thank-yous are listed for events in the last 90 days. */
export const THANK_YOU_WINDOW_DAYS = 90;
/** Anniversaries show from 30 days before until 7 days after the date. */
export const ANNIVERSARY_AHEAD_DAYS = 30;
export const ANNIVERSARY_LATE_DAYS = 7;

const DAY = 86_400_000;
const toTime = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function addDays(iso: string, days: number) {
  return new Date(toTime(iso) + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(fromIso: string, toIso: string) {
  return Math.round((toTime(toIso) - toTime(fromIso)) / DAY);
}

/** The event's month/day in a given year (29 Feb becomes 28 Feb in other years). */
function sameDayIn(eventDate: string, year: number) {
  const month = Number(eventDate.slice(5, 7));
  const day = Number(eventDate.slice(8, 10));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export type Anniversary = { booking: BookingRow; date: string; year: number; years: number; daysAway: number };

/** Anniversaries in the reminder window that haven't been sent for that year yet, soonest first. */
export function dueAnniversaries(bookings: BookingRow[], today: string): Anniversary[] {
  const thisYear = Number(today.slice(0, 4));
  const due: Anniversary[] = [];
  for (const booking of bookings) {
    if (!HAPPENED.includes(booking.status)) continue;
    const eventYear = Number(booking.event_date.slice(0, 4));
    for (const year of [thisYear - 1, thisYear, thisYear + 1]) {
      if (year <= eventYear) continue;
      const date = sameDayIn(booking.event_date, year);
      const daysAway = daysBetween(today, date);
      if (daysAway < -ANNIVERSARY_LATE_DAYS || daysAway > ANNIVERSARY_AHEAD_DAYS) continue;
      if (booking.anniversary_sent_year === year) continue;
      due.push({ booking, date, year, years: year - eventYear, daysAway });
    }
  }
  return due.sort((a, b) => a.daysAway - b.daysAway);
}
