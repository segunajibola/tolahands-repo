"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { GalleryItem } from "@/types";

const SWIPE_DISTANCE = 80;
const SWIPE_VELOCITY = 500;

const noopSubscribe = () => () => {};
/** False during server render and hydration, true once mounted in the browser. */
function useMounted() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * Full-screen photo viewer: swipe (touch or mouse drag), arrow buttons,
 * ← / → keys, Esc or the close button to exit. Locks page scroll while open
 * and returns focus to the image that opened it.
 */
export function Lightbox({
  images,
  index,
  onClose,
  onIndexChange,
}: {
  images: GalleryItem[];
  index: number | null;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const open = index !== null && images.length > 0;
  const [direction, setDirection] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const mounted = useMounted();

  const go = useCallback(
    (step: number) => {
      if (index === null || images.length < 2) return;
      setDirection(step);
      onIndexChange((index + step + images.length) % images.length);
    },
    [index, images.length, onIndexChange],
  );

  // Scroll lock + focus handling while open.
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const { overflow, paddingRight } = document.body.style;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      previousFocus?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go, onClose]);

  if (!mounted) return null;

  const current = open ? images[index] : null;
  const label = current?.title || current?.caption || "TolaHands Events decoration";

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) go(1);
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) go(-1);
  }

  return createPortal(
    <AnimatePresence>
      {open && current && (
        <motion.div
          key="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          className="fixed inset-0 z-[60] flex flex-col bg-[#120720]/95 text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex items-center justify-between px-4 py-3 sm:px-6">
            <span className="font-sans text-sm tabular-nums text-white/70" aria-live="polite">
              {index + 1} / {images.length}
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close photo viewer"
              className="flex h-11 w-11 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[color:var(--gold)]"
            >
              <X size={26} />
            </button>
          </div>

          <div className="relative flex-1 overflow-hidden" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={current.id}
                custom={direction}
                className="absolute inset-0 touch-pan-y px-2 sm:px-20"
                initial={{ x: direction >= 0 ? "60%" : "-60%", opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: direction >= 0 ? "-60%" : "60%", opacity: 0 }}
                transition={{ type: "tween", duration: 0.28, ease: "easeOut" }}
                drag={images.length > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.6}
                onDragEnd={onDragEnd}
              >
                <div className="relative h-full w-full">
                  <Image
                    src={current.src}
                    alt={label}
                    fill
                    priority
                    sizes="100vw"
                    className="pointer-events-none select-none object-contain"
                    draggable={false}
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous photo"
                  className="absolute left-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white transition-colors hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-[color:var(--gold)] sm:left-5"
                >
                  <ChevronLeft size={28} />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next photo"
                  className="absolute right-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white transition-colors hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-[color:var(--gold)] sm:right-5"
                >
                  <ChevronRight size={28} />
                </button>
              </>
            )}
          </div>

          <div className="min-h-16 px-6 pb-6 pt-3 text-center">
            {current.title && <p className="font-serif text-xl">{current.title}</p>}
            {current.caption && <p className="mx-auto mt-1 max-w-2xl font-sans text-sm text-white/70">{current.caption}</p>}
            {!current.title && !current.caption && current.category && (
              <p className="font-sans text-xs uppercase tracking-[0.3em] text-[color:var(--gold)]">{current.category}</p>
            )}
          </div>

          {/* Warm the cache for the neighbouring photos so swiping feels instant. */}
          {images.length > 1 && (
            <div className="hidden" aria-hidden="true">
              {[images[(index + 1) % images.length], images[(index - 1 + images.length) % images.length]].map((item) => (
                <Image key={`preload-${item.id}`} src={item.src} alt="" width={1200} height={800} sizes="100vw" />
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
