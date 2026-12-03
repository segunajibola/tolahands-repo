"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, X } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { SelectField } from "@/components/ui/FormField";
import { createGalleryImages, type NewGalleryImage } from "@/lib/actions/admin";
import type { Category } from "@/lib/admin/queries";
import { prepareImage } from "@/lib/image-resize";
import { BUCKETS, IMAGE_LIMITS } from "@/lib/storage";
import { createClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import { EXTENSION_FOR_TYPE } from "@/lib/validation";

type ItemStatus = "ready" | "processing" | "uploading" | "done" | "error";
type Item = {
  key: string;
  file: File;
  preview: string;
  title: string;
  caption: string;
  status: ItemStatus;
  error?: string;
};

const MAX_FILES = 30;
const MAX_ORIGINAL_BYTES = 40 * 1024 * 1024; // before resizing in the browser

export function UploadForm({ categories }: { categories: Category[] }) {
  const notify = useToast();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [publish, setPublish] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [lastAdded, setLastAdded] = useState(0);

  // Free preview URLs when items are removed or the page is left.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const rejected: string[] = [];
    const next: Item[] = [];
    for (const file of Array.from(list)) {
      if (items.length + next.length >= MAX_FILES) {
        rejected.push(`${file.name} (max ${MAX_FILES} per upload)`);
        continue;
      }
      if (!IMAGE_LIMITS.galleryTypes.includes(file.type)) {
        rejected.push(`${file.name} (use JPG, PNG, WebP or AVIF; convert HEIC photos to JPG first)`);
        continue;
      }
      if (file.size > MAX_ORIGINAL_BYTES) {
        rejected.push(`${file.name} (over 40 MB)`);
        continue;
      }
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      next.push({ key: `${file.name}-${file.size}-${crypto.randomUUID()}`, file, preview, title: "", caption: "", status: "ready" });
    }
    if (rejected.length) notify({ ok: false, message: `Skipped: ${rejected.join("; ")}` });
    if (next.length) setItems((current) => [...current, ...next]);
    if (inputRef.current) inputRef.current.value = "";
  }

  function update(key: string, patch: Partial<Item>) {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function remove(key: string) {
    setItems((current) => {
      const item = current.find((i) => i.key === key);
      if (item) {
        URL.revokeObjectURL(item.preview);
        previews.current.delete(item.preview);
      }
      return current.filter((i) => i.key !== key);
    });
  }

  async function upload() {
    const queue = items.filter((item) => item.status === "ready" || item.status === "error");
    if (!queue.length) return;
    setBusy(true);

    const supabase = createClient();
    const year = new Date().getFullYear();
    const uploaded: { key: string; record: NewGalleryImage }[] = [];

    for (const item of queue) {
      try {
        update(item.key, { status: "processing", error: undefined });
        const prepared = await prepareImage(item.file, IMAGE_LIMITS.galleryMaxDimension);
        const type = prepared.file.type;
        if (!IMAGE_LIMITS.galleryTypes.includes(type)) throw new Error("Unsupported image type.");
        if (prepared.file.size > IMAGE_LIMITS.galleryMaxBytes) throw new Error("Still over 10 MB after resizing.");

        update(item.key, { status: "uploading" });
        const path = `${year}/${crypto.randomUUID()}.${EXTENSION_FOR_TYPE[type]}`;
        const { error } = await supabase.storage
          .from(BUCKETS.gallery)
          .upload(path, prepared.file, { contentType: type, cacheControl: "31536000", upsert: false });
        if (error) throw new Error(error.message.includes("row-level security") ? "Not allowed: please sign in again." : error.message);

        uploaded.push({
          key: item.key,
          record: {
            storagePath: path,
            width: prepared.width,
            height: prepared.height,
            title: item.title,
            caption: item.caption,
            categoryId: categoryId ? Number(categoryId) : null,
            isPublished: publish,
          },
        });
      } catch (error) {
        update(item.key, { status: "error", error: error instanceof Error ? error.message : "Upload failed." });
      }
    }

    if (uploaded.length) {
      try {
        const result = await createGalleryImages(uploaded.map((u) => u.record));
        notify(result);
        if (result.ok) {
          uploaded.forEach((u) => update(u.key, { status: "done" }));
          setLastAdded(uploaded.length);
          window.setTimeout(() => {
            setItems((current) => current.filter((i) => !uploaded.some((u) => u.key === i.key)));
          }, 1200);
          router.refresh();
        } else {
          uploaded.forEach((u) => update(u.key, { status: "error", error: result.message }));
        }
      } catch {
        uploaded.forEach((u) => update(u.key, { status: "error", error: "Couldn't save image details." }));
        notify({ ok: false, message: "Images uploaded but their details couldn't be saved. Please try again." });
      }
    }
    setBusy(false);
  }

  const readyCount = items.filter((item) => item.status === "ready" || item.status === "error").length;

  return (
    <div className="flex flex-col gap-6">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed bg-white px-6 py-12 text-center transition-colors",
          dragging ? "border-[color:var(--purple)] bg-[color:var(--purple-soft)]/40" : "border-[color:var(--border-soft)]",
        )}
      >
        <ImagePlus className="text-[color:var(--purple)]" size={32} />
        <p className="font-sans text-sm text-[color:var(--ink)]">Drag photos here, or</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="rounded-full bg-[color:var(--purple)] px-6 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
        >
          Choose photos
        </button>
        <p className="font-sans text-xs text-[color:var(--ink-muted)]">JPG, PNG, WebP or AVIF · up to {MAX_FILES} at a time</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={IMAGE_LIMITS.galleryTypes.join(",")}
          className="sr-only"
          onChange={(e) => addFiles(e.target.files)}
          aria-label="Choose photos to upload"
        />
      </div>

      {lastAdded > 0 && items.length === 0 && (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 font-sans text-sm text-emerald-900">
          <CheckCircle2 size={18} /> {lastAdded} image{lastAdded === 1 ? "" : "s"} added.
          <Link href="/admin/gallery" className="ml-auto font-medium underline">
            Manage gallery
          </Link>
        </p>
      )}

      {items.length > 0 && (
        <>
          <div className="grid gap-4 rounded-2xl border border-[color:var(--border-soft)] bg-white p-5 sm:grid-cols-2">
            <SelectField
              id="uploadCategory"
              label="Event type for these photos"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
              placeholder="No category"
            />
            <label className="flex items-center gap-3 self-end pb-3 font-sans text-sm text-[color:var(--ink)]">
              <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="h-4 w-4 accent-[color:var(--purple)]" />
              Publish to the website straight away
            </label>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.key} className="flex flex-col overflow-hidden rounded-2xl border border-[color:var(--border-soft)] bg-white">
                <div className="relative aspect-[4/3] bg-[color:var(--purple-soft)]/40">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview before upload */}
                  <img src={item.preview} alt="" className="h-full w-full object-cover" />
                  {item.status !== "ready" && item.status !== "error" && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/45 font-sans text-sm text-white">
                      {item.status === "done" ? <CheckCircle2 size={20} /> : <Loader2 size={20} className="animate-spin" />}
                      {item.status === "processing" ? "Optimising..." : item.status === "uploading" ? "Uploading..." : "Added"}
                    </div>
                  )}
                  {!busy && item.status !== "done" && (
                    <button
                      type="button"
                      onClick={() => remove(item.key)}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[color:var(--ink)] shadow hover:text-red-600"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-2 p-4">
                  <p className="truncate font-sans text-xs text-[color:var(--ink-muted)]" title={item.file.name}>
                    {item.file.name} · {(item.file.size / 1024 / 1024).toFixed(1)} MB
                  </p>
                  <input
                    value={item.title}
                    onChange={(e) => update(item.key, { title: e.target.value })}
                    maxLength={120}
                    placeholder="Title (optional)"
                    aria-label={`Title for ${item.file.name}`}
                    disabled={busy}
                    className="rounded-lg border border-[color:var(--border-soft)] px-3 py-2 font-sans text-sm outline-none focus:border-[color:var(--purple)]"
                  />
                  <textarea
                    value={item.caption}
                    onChange={(e) => update(item.key, { caption: e.target.value })}
                    maxLength={500}
                    rows={2}
                    placeholder="Caption (optional)"
                    aria-label={`Caption for ${item.file.name}`}
                    disabled={busy}
                    className="resize-none rounded-lg border border-[color:var(--border-soft)] px-3 py-2 font-sans text-sm outline-none focus:border-[color:var(--purple)]"
                  />
                  {item.status === "error" && (
                    <p className="flex items-start gap-1.5 font-sans text-xs text-red-600">
                      <AlertCircle size={14} className="mt-0.5 shrink-0" /> {item.error}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[color:var(--border-soft)] bg-white p-4 shadow-lg">
            <p className="flex-1 font-sans text-sm text-[color:var(--ink)]">
              {readyCount} photo{readyCount === 1 ? "" : "s"} ready{publish ? " · will be published" : " · will be saved as hidden"}
            </p>
            <button
              type="button"
              onClick={upload}
              disabled={busy || readyCount === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[color:var(--purple)] px-6 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
            >
              {busy && <Loader2 size={16} className="animate-spin" />}
              {busy ? "Uploading..." : `Upload ${readyCount} photo${readyCount === 1 ? "" : "s"}`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
