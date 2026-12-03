"use client";

import { useState } from "react";
import Image from "next/image";
import { Lightbox } from "@/components/gallery/Lightbox";
import { cn } from "@/lib/utils";

/** A single image (e.g. on the About page or a review) that opens in the lightbox. */
export function ClickableImage({
  src,
  alt,
  sizes,
  className,
  imageClassName,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  imageClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View larger: ${alt}`}
        className={cn(
          "group relative block overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--purple)]",
          className,
        )}
      >
        <Image src={src} alt={alt} fill sizes={sizes} className={cn("object-cover transition-transform duration-500 group-hover:scale-105", imageClassName)} />
      </button>
      <Lightbox
        images={[{ id: src, src, caption: null, title: null }]}
        index={open ? 0 : null}
        onClose={() => setOpen(false)}
        onIndexChange={() => undefined}
      />
    </>
  );
}
