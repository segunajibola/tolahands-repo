/**
 * Date helpers for the admin calendar. Event dates are plain YYYY-MM-DD
 * strings (no time zone), so everything here works in UTC to avoid
 * off-by-one-day shifts.
 */
export type MonthKey = { year: number; month: number }; // month: 1–12

export function parseMonth(value: unknown, fallback: MonthKey): MonthKey {
  if (typeof value !== "string") return fallback;
  const match = value.match(/^(\d{4})-(\d{2})$/);
  if (!match) return fallback;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2015 || year > 2100 || month < 1 || month > 12) return fallback;
  return { year, month };
}

export const monthParam = ({ year, month }: MonthKey) => `${year}-${String(month).padStart(2, "0")}`;

export function addMonths({ year, month }: MonthKey, delta: number): MonthKey {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** The weeks (Monday first) covering a month, as arrays of 7 YYYY-MM-DD strings. */
export function monthGrid({ year, month }: MonthKey): string[][] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7; // days since Monday
  const start = new Date(Date.UTC(year, month - 1, 1 - offset));
  const last = new Date(Date.UTC(year, month, 0));
  const weeks: string[][] = [];
  const cursor = new Date(start);
  while (cursor <= last || weeks.length === 0 || weeks[weeks.length - 1].length < 7) {
    if (!weeks.length || weeks[weeks.length - 1].length === 7) {
      if (cursor > last) break;
      weeks.push([]);
    }
    weeks[weeks.length - 1].push(isoDate(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return weeks;
}

export const monthLabel = ({ year, month }: MonthKey) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
