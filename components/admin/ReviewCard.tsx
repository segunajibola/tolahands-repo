"use client";

import { useState, useTransition } from "react";
import { Check, Pencil, RotateCcw, Star, Trash2, X } from "lucide-react";
import { ClickableImage } from "@/components/gallery/ClickableImage";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { useToast } from "@/components/admin/Toast";
import { SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import { deleteReview, setReviewStatus, updateReview, type ActionResult } from "@/lib/actions/admin";
import type { AdminReview } from "@/lib/admin/queries";
import { cn } from "@/lib/utils";

const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const buttonBase =
  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-sm font-medium transition-colors disabled:opacity-50";

export function ReviewCard({ review, eventTypes, years }: { review: AdminReview; eventTypes: string[]; years: number[] }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function run(action: () => Promise<ActionResult>, after?: (result: ActionResult) => void) {
    startTransition(async () => {
      try {
        const result = await action();
        notify(result);
        after?.(result);
      } catch {
        notify({ ok: false, message: "Something went wrong. Please refresh and try again." });
      }
    });
  }

  function save(formData: FormData) {
    run(
      () => updateReview(review.id, formData),
      (result) => {
        setErrors(result.fieldErrors ?? {});
        if (result.ok) setEditing(false);
      },
    );
  }

  function remove() {
    if (!window.confirm(`Delete the review from ${review.full_name}? This can't be undone.`)) return;
    run(() => deleteReview(review.id));
  }

  // Older reviews may use an event type that isn't in today's list.
  const typeOptions = review.event_type && !eventTypes.includes(review.event_type) ? [review.event_type, ...eventTypes] : eventTypes;
  const yearOptions = years.includes(review.event_year) ? years : [...years, review.event_year].sort((a, b) => b - a);

  return (
    <article className={cn("rounded-2xl border bg-white p-5", review.status === "pending" ? "border-amber-200" : "border-[color:var(--border-soft)]", pending && "opacity-70")}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="font-serif text-xl text-[color:var(--purple-deep)]">{review.full_name}</h2>
        <StatusBadge status={review.status} />
        {review.rating ? (
          <span className="flex items-center gap-0.5 text-[color:var(--gold)]" aria-label={`Rated ${review.rating} out of 5`}>
            {Array.from({ length: review.rating }, (_, i) => (
              <Star key={i} size={14} fill="currentColor" />
            ))}
          </span>
        ) : null}
      </header>
      <p className="mt-1 font-sans text-xs text-[color:var(--ink-muted)]">
        {[review.event_type, review.event_year].filter(Boolean).join(" · ")} · Submitted {dateTime.format(new Date(review.created_at))}
        {review.reviewed_at && ` · ${review.status === "approved" ? "Approved" : "Rejected"} ${dateTime.format(new Date(review.reviewed_at))}`}
      </p>

      {editing ? (
        <form action={save} className="mt-4 flex flex-col gap-4">
          <TextField id={`fullName-${review.id}`} name="fullName" label="Name" defaultValue={review.full_name} maxLength={80} required error={errors.fullName} />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField id={`eventType-${review.id}`} name="eventType" label="Event or service" defaultValue={review.event_type ?? ""} options={typeOptions} placeholder="Not specified" error={errors.eventType} />
            <SelectField id={`eventYear-${review.id}`} name="eventYear" label="Year" defaultValue={String(review.event_year)} options={yearOptions.map(String)} required error={errors.eventYear} />
            <SelectField id={`rating-${review.id}`} name="rating" label="Rating" defaultValue={review.rating ? String(review.rating) : ""} options={["5", "4", "3", "2", "1"]} placeholder="No rating" />
          </div>
          <TextAreaField id={`body-${review.id}`} name="body" label="Review" defaultValue={review.body} maxLength={2000} rows={6} required error={errors.body} />
          <SelectField
            id={`status-${review.id}`}
            name="status"
            label="Status"
            defaultValue={review.status}
            required
            options={[
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved (visible on website)" },
              { value: "rejected", label: "Rejected" },
            ]}
          />
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className={cn(buttonBase, "bg-[color:var(--purple)] text-white hover:bg-[color:var(--purple-deep)]")}>
              Save changes
            </button>
            <button type="button" onClick={() => { setEditing(false); setErrors({}); }} className={cn(buttonBase, "text-[color:var(--ink-muted)] hover:bg-[color:var(--purple-soft)]")}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-4 whitespace-pre-line font-sans text-sm leading-relaxed text-[color:var(--ink)]">{review.body}</p>
          {review.photoUrl && (
            <ClickableImage src={review.photoUrl} alt={`Photo from ${review.full_name}`} sizes="160px" className="mt-4 aspect-square w-32 rounded-xl" />
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {review.status !== "approved" && (
              <button type="button" disabled={pending} onClick={() => run(() => setReviewStatus(review.id, "approved"))} className={cn(buttonBase, "bg-emerald-600 text-white hover:bg-emerald-700")}>
                <Check size={16} /> Approve
              </button>
            )}
            {review.status !== "rejected" && (
              <button type="button" disabled={pending} onClick={() => run(() => setReviewStatus(review.id, "rejected"))} className={cn(buttonBase, "border border-red-200 text-red-700 hover:bg-red-50")}>
                <X size={16} /> Reject
              </button>
            )}
            {review.status !== "pending" && (
              <button type="button" disabled={pending} onClick={() => run(() => setReviewStatus(review.id, "pending"))} className={cn(buttonBase, "border border-[color:var(--border-soft)] text-[color:var(--ink)] hover:bg-[color:var(--purple-soft)]")}>
                <RotateCcw size={16} /> Back to pending
              </button>
            )}
            <button type="button" disabled={pending} onClick={() => setEditing(true)} className={cn(buttonBase, "border border-[color:var(--border-soft)] text-[color:var(--ink)] hover:bg-[color:var(--purple-soft)]")}>
              <Pencil size={16} /> Edit
            </button>
            <button type="button" disabled={pending} onClick={remove} className={cn(buttonBase, "ml-auto text-red-700 hover:bg-red-50")}>
              <Trash2 size={16} /> Delete
            </button>
          </div>
        </>
      )}
    </article>
  );
}
