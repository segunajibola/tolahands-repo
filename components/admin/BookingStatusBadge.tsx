import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/types/database";

export const bookingStatusStyles: Record<BookingStatus, string> = {
  new: "bg-amber-100 text-amber-900",
  contacted: "bg-sky-100 text-sky-900",
  confirmed: "bg-emerald-100 text-emerald-900",
  completed: "bg-[color:var(--purple-soft)] text-[color:var(--purple-deep)]",
  cancelled: "bg-gray-200 text-gray-700",
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <span className={cn("rounded-full px-2.5 py-0.5 font-sans text-xs font-medium capitalize", bookingStatusStyles[status])}>{status}</span>;
}
