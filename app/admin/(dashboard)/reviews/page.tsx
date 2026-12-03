import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareQuote } from "lucide-react";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { ReviewCard } from "@/components/admin/ReviewCard";
import { getReviewCounts, getReviews } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { reviewEventTypes } from "@/lib/data";
import { cn } from "@/lib/utils";
import { reviewYears } from "@/lib/validation";
import type { ReviewStatus } from "@/types/database";

export const metadata: Metadata = { title: "Reviews" };

const FILTERS = ["pending", "approved", "rejected", "all"] as const;
type Filter = (typeof FILTERS)[number];

export default async function AdminReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  await requireAdmin();
  const { status } = await searchParams;
  const filter: Filter = FILTERS.includes(status as Filter) ? (status as Filter) : "pending";

  const [counts, reviews] = await Promise.all([getReviewCounts(), getReviews(filter as ReviewStatus | "all")]);
  const countFor: Record<Filter, number> = { ...counts, all: counts.total };

  return (
    <div className="flex flex-col gap-6">
      <AdminHeading
        title="Reviews"
        description="Approve reviews to publish them on the Testimonials page. Pending and rejected reviews are never shown publicly."
      />

      <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Filter reviews by status">
        {FILTERS.map((item) => (
          <Link
            key={item}
            href={`/admin/reviews?status=${item}`}
            role="tab"
            aria-selected={filter === item}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 font-sans text-sm capitalize transition-colors",
              filter === item
                ? "border-[color:var(--purple)] bg-[color:var(--purple)] text-white"
                : "border-[color:var(--border-soft)] bg-white text-[color:var(--ink)] hover:border-[color:var(--purple)]",
            )}
          >
            {item}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs tabular-nums",
                filter === item ? "bg-white/20" : "bg-[color:var(--purple-soft)]",
              )}
            >
              {countFor[item]}
            </span>
          </Link>
        ))}
      </div>

      {reviews.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[color:var(--border-soft)] bg-white px-6 py-16 text-center">
          <MessageSquareQuote className="text-[color:var(--purple)]" size={28} />
          <p className="font-sans text-sm text-[color:var(--ink-muted)]">
            {filter === "pending" ? "No reviews waiting for approval." : `No ${filter === "all" ? "" : `${filter} `}reviews.`}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {reviews.map((review) => (
            <li key={review.id}>
              <ReviewCard review={review} eventTypes={reviewEventTypes} years={reviewYears()} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
