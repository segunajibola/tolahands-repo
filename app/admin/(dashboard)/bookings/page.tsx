import type { Metadata } from "next";
import Link from "next/link";
import { CalendarHeart } from "lucide-react";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { BookingCard } from "@/components/admin/BookingCard";
import { getBookingCounts, getBookings, getFollowupTemplates, type BookingFilter } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { reviewHref } from "@/lib/data";
import { publicEnv } from "@/lib/env";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Bookings" };

const FILTERS: { value: BookingFilter; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
];

const EMPTY: Record<BookingFilter, string> = {
  open: "No open booking requests. New ones from the website will appear here.",
  new: "No new booking requests.",
  contacted: "No bookings marked as contacted.",
  confirmed: "No confirmed bookings.",
  completed: "No completed events yet.",
  cancelled: "No cancelled bookings.",
  all: "No booking requests yet. They arrive here from the booking form on the Contact page.",
};

export default async function AdminBookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  await requireAdmin();
  const { status } = await searchParams;
  const filter = (FILTERS.find((f) => f.value === status)?.value ?? "open") as BookingFilter;
  const [counts, bookings, templates] = await Promise.all([getBookingCounts(), getBookings(filter), getFollowupTemplates()]);
  const reviewLink = `${publicEnv.siteUrl}${reviewHref}`;

  return (
    <div className="flex flex-col gap-6">
      <AdminHeading
        title="Bookings"
        description="Requests from the booking form on the Contact page. Open bookings are sorted by event date, soonest first."
      />

      <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Filter bookings by status">
        {FILTERS.map(({ value, label }) => (
          <Link
            key={value}
            href={`/admin/bookings?status=${value}`}
            role="tab"
            aria-selected={filter === value}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 font-sans text-sm transition-colors",
              filter === value
                ? "border-[color:var(--purple)] bg-[color:var(--purple)] text-white"
                : "border-[color:var(--border-soft)] bg-white text-[color:var(--ink)] hover:border-[color:var(--purple)]",
            )}
          >
            {label}
            <span className={cn("rounded-full px-2 py-0.5 text-xs tabular-nums", filter === value ? "bg-white/20" : "bg-[color:var(--purple-soft)]")}>
              {counts[value]}
            </span>
          </Link>
        ))}
      </div>

      {bookings.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[color:var(--border-soft)] bg-white px-6 py-16 text-center">
          <CalendarHeart className="text-[color:var(--purple)]" size={28} />
          <p className="max-w-sm font-sans text-sm text-[color:var(--ink-muted)]">{EMPTY[filter]}</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <BookingCard booking={booking} thankYouTemplate={templates.thankYou} reviewLink={reviewLink} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
