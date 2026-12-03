"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, Loader2, Star, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FieldMessage, Label, SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import { reviewEventTypes } from "@/lib/data";
import { prepareImage } from "@/lib/image-resize";
import { IMAGE_LIMITS } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { reviewFieldsFromForm, reviewSchema, reviewYears } from "@/lib/validation";

type Status = "idle" | "submitting" | "success" | "error";
const MAX_BODY = 2000;

export function ReviewForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [rating, setRating] = useState(0);
  const [bodyLength, setBodyLength] = useState(0);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function choosePhoto(file: File | undefined) {
    setErrors((prev) => ({ ...prev, photo: "" }));
    if (!file) return;
    if (!IMAGE_LIMITS.reviewTypes.includes(file.type) && !file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, photo: "Please choose a JPG, PNG or WebP photo." }));
      return;
    }
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  function removePhoto() {
    setPhoto(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("rating", rating ? String(rating) : "");
    formData.delete("photo");

    const parsed = reviewSchema.safeParse(reviewFieldsFromForm(formData));
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
      setErrors(fieldErrors);
      setStatus("error");
      setMessage("Please check the highlighted fields.");
      return;
    }

    setStatus("submitting");
    setErrors({});
    setMessage("");

    try {
      if (photo) {
        const prepared = await prepareImage(photo, IMAGE_LIMITS.reviewMaxDimension, 0.85);
        if (prepared.file.size > IMAGE_LIMITS.reviewMaxBytes) {
          setStatus("error");
          setErrors({ photo: "This photo is too large even after resizing (5 MB max)." });
          setMessage("Please choose a smaller photo.");
          return;
        }
        formData.set("photo", prepared.file);
      }

      const res = await fetch("/api/reviews", { method: "POST", body: formData });
      const data = (await res.json().catch(() => ({}))) as { error?: string; fieldErrors?: Record<string, string> };
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        throw new Error(data.error ?? "Something went wrong. Please try again.");
      }

      setStatus("success");
      formRef.current?.reset();
      setRating(0);
      setBodyLength(0);
      removePhoto();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
  }

  if (status === "success") {
    return (
      <div role="status" className="flex flex-col items-center gap-4 rounded-3xl bg-[color:var(--purple-soft)]/40 px-6 py-14 text-center">
        <CheckCircle2 className="text-[color:var(--purple)]" size={40} />
        <h2 className="font-serif text-3xl text-[color:var(--purple-deep)]">Thank you!</h2>
        <p className="max-w-md font-sans text-[color:var(--ink-muted)]">
          Your review has been received. Our team will read it and publish it on the website once it has been approved.
        </p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <Button href="/testimonials">Read other reviews</Button>
          <Button variant="outline" onClick={() => setStatus("idle")}>
            Submit another review
          </Button>
        </div>
      </div>
    );
  }

  const submitting = status === "submitting";

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {/* Honeypot: hidden from people, often filled in by spam bots. */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <TextField
        id="fullName"
        label="Full name"
        required
        maxLength={80}
        autoComplete="name"
        placeholder="Your full name"
        error={errors.fullName}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          id="eventType"
          label="Event or service"
          required
          defaultValue=""
          options={reviewEventTypes}
          placeholder="Choose one"
          error={errors.eventType}
        />
        <SelectField
          id="eventYear"
          label="Year of your event"
          required
          defaultValue=""
          options={reviewYears().map(String)}
          placeholder="Choose a year"
          error={errors.eventYear}
        />
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 font-sans text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--ink-muted)]">
          Rating (optional)
        </legend>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(rating === value ? 0 : value)}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              aria-pressed={rating >= value}
              className="rounded-md p-1 text-[color:var(--gold)] transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-[color:var(--purple)]"
            >
              <Star size={28} strokeWidth={1.5} fill={rating >= value ? "currentColor" : "none"} />
            </button>
          ))}
          {rating > 0 && (
            <span className="ml-2 font-sans text-sm text-[color:var(--ink-muted)]">{rating} / 5</span>
          )}
        </div>
      </fieldset>

      <TextAreaField
        id="body"
        label="Your review"
        required
        maxLength={MAX_BODY}
        rows={6}
        placeholder="Tell us about your experience with TolaHands Events..."
        onChange={(e) => setBodyLength(e.target.value.length)}
        error={errors.body}
        hint={`${bodyLength} / ${MAX_BODY}`}
      />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="photo">Photo (optional)</Label>
        {preview ? (
          <div className="relative w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file not uploaded yet */}
            <img src={preview} alt="Selected photo preview" className="h-40 w-auto rounded-xl object-cover" />
            <button
              type="button"
              onClick={removePhoto}
              aria-label="Remove photo"
              className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-[color:var(--purple-deep)] text-white shadow"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <label
            htmlFor="photo"
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[color:var(--border-soft)] bg-white px-4 py-5 font-sans text-sm text-[color:var(--ink-muted)] transition-colors hover:border-[color:var(--purple)]",
              errors.photo && "border-red-500",
            )}
          >
            <ImagePlus className="text-[color:var(--purple)]" size={22} />
            Add a photo of you or your event (JPG, PNG or WebP)
          </label>
        )}
        <input
          ref={fileRef}
          id="photo"
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => choosePhoto(e.target.files?.[0])}
        />
        <FieldMessage id="photo" error={errors.photo} />
      </div>

      <Button type="submit" className="mt-2 self-start" disabled={submitting}>
        {submitting && <Loader2 size={16} className="animate-spin" />}
        {submitting ? "Sending..." : "Submit Review"}
      </Button>

      {status === "error" && message && (
        <p role="alert" className="font-sans text-sm text-red-600">
          {message}
        </p>
      )}
    </form>
  );
}
