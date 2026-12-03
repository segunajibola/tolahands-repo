"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, ImageOff, Pencil, Trash2, X } from "lucide-react";
import { Lightbox } from "@/components/gallery/Lightbox";
import { useToast } from "@/components/admin/Toast";
import { SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import {
  deleteGalleryImage,
  reorderGallery,
  setGalleryPublished,
  updateGalleryImage,
  type ActionResult,
} from "@/lib/actions/admin";
import type { AdminGalleryImage, Category } from "@/lib/admin/queries";
import { cn } from "@/lib/utils";

type View = "all" | "published" | "hidden";

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border-soft)] bg-white text-[color:var(--ink)] transition-colors hover:border-[color:var(--purple)] hover:text-[color:var(--purple)] disabled:opacity-40";

export function GalleryManager({ images, categories }: { images: AdminGalleryImage[]; categories: Category[] }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [order, setOrder] = useState<string[] | null>(null); // unsaved local order
  const [view, setView] = useState<View>("all");
  const [editing, setEditing] = useState<AdminGalleryImage | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const byId = new Map(images.map((image) => [image.id, image]));
  const ordered = (order ?? images.map((image) => image.id)).map((id) => byId.get(id)).filter((i): i is AdminGalleryImage => Boolean(i));
  const visible = ordered.filter((image) => view === "all" || (view === "published" ? image.isPublished : !image.isPublished));
  const dirty = order !== null;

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

  function move(id: string, toIndex: number) {
    const ids = ordered.map((image) => image.id);
    const from = ids.indexOf(id);
    if (from < 0 || toIndex < 0 || toIndex >= ids.length || from === toIndex) return;
    ids.splice(toIndex, 0, ...ids.splice(from, 1));
    setOrder(ids);
  }

  function saveOrder() {
    if (!order) return;
    run(() => reorderGallery(order), (result) => result.ok && setOrder(null));
  }

  function saveDetails(formData: FormData) {
    if (!editing) return;
    run(
      () => updateGalleryImage(editing.id, formData),
      (result) => {
        setErrors(result.fieldErrors ?? {});
        if (result.ok) setEditing(null);
      },
    );
  }

  function remove(image: AdminGalleryImage) {
    if (!window.confirm(`Delete ${image.title ? `“${image.title}”` : "this image"}? It will be removed from the website and from storage.`)) return;
    if (order) setOrder(order.filter((id) => id !== image.id));
    run(() => deleteGalleryImage(image.id));
  }

  if (images.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[color:var(--border-soft)] bg-white px-6 py-16 text-center">
        <ImageOff className="text-[color:var(--purple)]" size={28} />
        <p className="font-sans text-sm text-[color:var(--ink-muted)]">No images yet.</p>
        <Link href="/admin/upload" className="font-sans text-sm font-medium text-[color:var(--purple)] hover:underline">
          Upload your first images
        </Link>
      </div>
    );
  }

  const counts = { all: images.length, published: images.filter((i) => i.isPublished).length, hidden: images.filter((i) => !i.isPublished).length };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "published", "hidden"] as View[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setView(item)}
            aria-pressed={view === item}
            className={cn(
              "rounded-full border px-4 py-2 font-sans text-sm capitalize transition-colors",
              view === item ? "border-[color:var(--purple)] bg-[color:var(--purple)] text-white" : "border-[color:var(--border-soft)] bg-white hover:border-[color:var(--purple)]",
            )}
          >
            {item} ({counts[item]})
          </button>
        ))}
        <p className="ml-auto hidden font-sans text-xs text-[color:var(--ink-muted)] md:block">Drag images, or use the arrows, to change the order.</p>
      </div>

      {dirty && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-[color:var(--gold)] bg-[color:var(--ivory)] px-4 py-3 shadow-sm">
          <p className="flex-1 font-sans text-sm text-[color:var(--ink)]">You&rsquo;ve changed the display order.</p>
          <button type="button" onClick={() => setOrder(null)} disabled={pending} className="rounded-full px-4 py-2 font-sans text-sm text-[color:var(--ink-muted)] hover:bg-[color:var(--purple-soft)]">
            Undo
          </button>
          <button type="button" onClick={saveOrder} disabled={pending} className="rounded-full bg-[color:var(--purple)] px-5 py-2 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60">
            {pending ? "Saving..." : "Save order"}
          </button>
        </div>
      )}

      <ul className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", pending && "opacity-80")}>
        {visible.map((image) => {
          const position = ordered.indexOf(image);
          return (
            <li
              key={image.id}
              draggable={view === "all"}
              onDragStart={() => setDragId(image.id)}
              onDragOver={(e) => view === "all" && e.preventDefault()}
              onDrop={() => {
                if (dragId) move(dragId, position);
                setDragId(null);
              }}
              onDragEnd={() => setDragId(null)}
              className={cn("flex flex-col overflow-hidden rounded-2xl border bg-white", dragId === image.id ? "border-[color:var(--purple)] opacity-50" : "border-[color:var(--border-soft)]")}
            >
              <button type="button" onClick={() => setPreview(visible.indexOf(image))} className="relative aspect-[4/3] w-full bg-[color:var(--purple-soft)]/40" aria-label="Preview image">
                <Image src={image.src} alt={image.title ?? "Gallery image"} fill sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 90vw" className="object-cover" />
                <span className={cn("absolute left-3 top-3 rounded-full px-2.5 py-0.5 font-sans text-xs font-medium", image.isPublished ? "bg-emerald-600 text-white" : "bg-black/60 text-white")}>
                  {image.isPublished ? "Published" : "Hidden"}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-0.5 font-sans text-xs tabular-nums text-[color:var(--ink)]">#{position + 1}</span>
              </button>
              <div className="flex flex-1 flex-col gap-1 p-4">
                <p className="font-sans text-sm font-medium text-[color:var(--ink)]">{image.title || <span className="text-[color:var(--ink-muted)]">Untitled</span>}</p>
                <p className="font-sans text-xs text-[color:var(--ink-muted)]">{image.categoryName ?? "No category"}</p>
                {image.caption && <p className="line-clamp-2 font-sans text-xs text-[color:var(--ink-muted)]">{image.caption}</p>}
                <div className="mt-auto flex items-center gap-1.5 pt-3">
                  {view === "all" && (
                    <>
                      <GripVertical size={18} className="hidden cursor-grab text-[color:var(--ink-muted)] md:block" aria-hidden="true" />
                      <button type="button" className={iconButton} onClick={() => move(image.id, position - 1)} disabled={pending || position === 0} aria-label="Move earlier">
                        <ArrowUp size={16} />
                      </button>
                      <button type="button" className={iconButton} onClick={() => move(image.id, position + 1)} disabled={pending || position === ordered.length - 1} aria-label="Move later">
                        <ArrowDown size={16} />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className={cn(iconButton, "ml-auto")}
                    disabled={pending}
                    onClick={() => run(() => setGalleryPublished(image.id, !image.isPublished))}
                    aria-label={image.isPublished ? "Hide from website" : "Publish to website"}
                    title={image.isPublished ? "Hide from website" : "Publish to website"}
                  >
                    {image.isPublished ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <button type="button" className={iconButton} disabled={pending} onClick={() => { setErrors({}); setEditing(image); }} aria-label="Edit details" title="Edit details">
                    <Pencil size={16} />
                  </button>
                  <button type="button" className={cn(iconButton, "hover:border-red-400 hover:text-red-600")} disabled={pending} onClick={() => remove(image)} aria-label="Delete image" title="Delete image">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {visible.length === 0 && <p className="font-sans text-sm text-[color:var(--ink-muted)]">No {view} images.</p>}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Edit image details">
          <div className="max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[color:var(--purple-deep)]">Edit image</h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="rounded-full p-2 hover:bg-[color:var(--purple-soft)]">
                <X size={20} />
              </button>
            </div>
            <div className="relative mt-4 aspect-video overflow-hidden rounded-xl bg-[color:var(--purple-soft)]/40">
              <Image src={editing.src} alt="" fill sizes="512px" className="object-contain" />
            </div>
            <form action={saveDetails} className="mt-4 flex flex-col gap-4">
              <TextField id="title" label="Title" defaultValue={editing.title ?? ""} maxLength={120} placeholder="e.g. Garden wedding reception" error={errors.title} />
              <TextAreaField id="caption" label="Caption" defaultValue={editing.caption ?? ""} maxLength={500} rows={3} placeholder="Optional short description" error={errors.caption} />
              <SelectField
                id="categoryId"
                label="Event type"
                defaultValue={editing.categoryId ? String(editing.categoryId) : ""}
                options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
                placeholder="No category"
              />
              <label className="flex items-center gap-3 font-sans text-sm text-[color:var(--ink)]">
                <input type="checkbox" name="isPublished" defaultChecked={editing.isPublished} className="h-4 w-4 accent-[color:var(--purple)]" />
                Published (visible on the website)
              </label>
              <div className="flex gap-2">
                <button type="submit" disabled={pending} className="rounded-full bg-[color:var(--purple)] px-6 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60">
                  {pending ? "Saving..." : "Save"}
                </button>
                <button type="button" onClick={() => setEditing(null)} className="rounded-full px-5 py-2.5 font-sans text-sm text-[color:var(--ink-muted)] hover:bg-[color:var(--purple-soft)]">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Lightbox
        images={visible.map((image) => ({ id: image.id, src: image.src, title: image.title, caption: image.caption, category: image.categoryName }))}
        index={preview}
        onClose={() => setPreview(null)}
        onIndexChange={setPreview}
      />
    </>
  );
}
