"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { Lightbox } from "@/components/gallery/Lightbox";
import { cn } from "@/lib/utils";
import type { GalleryItem } from "@/types";

/**
 * Clickable photo grid. Every tile opens the lightbox, where visitors can keep
 * browsing the whole (filtered) set without leaving the page.
 */
export function GalleryGrid({
  images,
  categories = [],
  limit,
  emptyMessage = "New photographs are on their way. Check back soon.",
}: {
  images: GalleryItem[];
  categories?: string[];
  limit?: number;
  emptyMessage?: string;
}) {
  const [filter, setFilter] = useState<string>("All");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const visible = useMemo(() => {
    const filtered = filter === "All" ? images : images.filter((image) => image.category === filter);
    return limit ? filtered.slice(0, limit) : filtered;
  }, [images, filter, limit]);

  if (!images.length) {
    return (
      <div className="mt-14 flex flex-col items-center gap-3 rounded-3xl border border-dashed border-[color:var(--border-soft)] px-6 py-16 text-center">
        <ImageOff className="text-[color:var(--purple)]" size={28} />
        <p className="max-w-sm font-sans text-sm text-[color:var(--ink-muted)]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      {categories.length > 1 && (
        <div className="mt-10 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter photos by event type">
          {["All", ...categories].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setFilter(category)}
              aria-pressed={filter === category}
              className={cn(
                "rounded-full border px-4 py-2 font-sans text-xs font-medium uppercase tracking-wide transition-colors",
                filter === category
                  ? "border-[color:var(--purple)] bg-[color:var(--purple)] text-white"
                  : "border-[color:var(--border-soft)] text-[color:var(--purple-deep)] hover:border-[color:var(--purple)]",
              )}
            >
              {category}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {visible.map((image, index) => (
          <li key={image.id} className={cn(index % 7 === 0 && "col-span-2 row-span-2 sm:col-span-1 sm:row-span-1")}>
            <button
              type="button"
              onClick={() => setOpenIndex(index)}
              aria-label={`Open photo ${index + 1} of ${visible.length}${image.title ? `: ${image.title}` : ""}`}
              className="group relative block aspect-square w-full overflow-hidden rounded-2xl bg-[color:var(--purple-soft)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--purple)]"
            >
              <Image
                src={image.src}
                alt={image.title || image.caption || "TolaHands Events decoration"}
                fill
                {...(image.blurDataURL ? { placeholder: "blur" as const, blurDataURL: image.blurDataURL } : {})}
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(min-width: 1152px) 370px, (min-width: 640px) 33vw, 50vw"
              />
              {image.title && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-2 pt-8 text-left font-sans text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {image.title}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {visible.length === 0 && (
        <p className="mt-10 text-center font-sans text-sm text-[color:var(--ink-muted)]">No photos in this category yet.</p>
      )}

      <Lightbox images={visible} index={openIndex} onClose={() => setOpenIndex(null)} onIndexChange={setOpenIndex} />
    </>
  );
}
