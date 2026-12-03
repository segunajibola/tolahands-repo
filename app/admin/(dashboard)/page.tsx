import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, ImageIcon, MessageSquareQuote, ThumbsUp } from "lucide-react";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { ReviewLinkCard } from "@/components/admin/ReviewLinkCard";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { getGalleryCounts, getRecentReviews, getReviewCounts } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Overview" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [reviews, gallery, recent] = await Promise.all([getReviewCounts(), getGalleryCounts(), getRecentReviews(5)]);

  const stats = [
    { label: "Total reviews", value: reviews.total, icon: MessageSquareQuote, href: "/admin/reviews?status=all" },
    { label: "Pending reviews", value: reviews.pending, icon: Clock, href: "/admin/reviews?status=pending", highlight: reviews.pending > 0 },
    { label: "Approved reviews", value: reviews.approved, icon: ThumbsUp, href: "/admin/reviews?status=approved" },
    { label: "Published images", value: gallery.published, icon: ImageIcon, href: "/admin/gallery", note: `${gallery.total} in total` },
  ];

  return (
    <div className="flex flex-col gap-8">
      <AdminHeading title="Overview" description="A quick look at reviews and the gallery." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href, highlight, note }) => (
          <Link
            key={label}
            href={href}
            className={`rounded-2xl border bg-white p-5 transition-shadow hover:shadow-md ${highlight ? "border-amber-300" : "border-[color:var(--border-soft)]"}`}
          >
            <Icon size={20} className={highlight ? "text-amber-600" : "text-[color:var(--purple)]"} />
            <p className="mt-3 font-serif text-4xl text-[color:var(--purple-deep)]">{value}</p>
            <p className="font-sans text-sm text-[color:var(--ink-muted)]">{label}</p>
            {note && <p className="mt-1 font-sans text-xs text-[color:var(--ink-muted)]">{note}</p>}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl text-[color:var(--purple-deep)]">Recent submissions</h2>
            <Link href="/admin/reviews" className="flex items-center gap-1 font-sans text-sm text-[color:var(--purple)] hover:underline">
              All reviews <ArrowRight size={14} />
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-6 font-sans text-sm text-[color:var(--ink-muted)]">
              No reviews yet. Share the review link with your customers to start collecting them.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[color:var(--border-soft)]">
              {recent.map((review) => (
                <li key={review.id} className="flex flex-col gap-1 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-sans text-sm font-medium text-[color:var(--ink)]">{review.full_name}</span>
                    <StatusBadge status={review.status} />
                    <span className="ml-auto font-sans text-xs text-[color:var(--ink-muted)]">
                      {dateFormat.format(new Date(review.created_at))}
                    </span>
                  </div>
                  <p className="line-clamp-2 font-sans text-sm text-[color:var(--ink-muted)]">{review.body}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="lg:col-span-2">
          <ReviewLinkCard siteUrl={publicEnv.siteUrl} />
        </div>
      </div>
    </div>
  );
}
