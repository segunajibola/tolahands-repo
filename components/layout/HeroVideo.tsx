"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Background video for the homepage hero.
 *
 * - Starts downloading only after the page (and its photos) has loaded, so it
 *   never competes with the images for bandwidth on mobile data.
 * - Skipped for visitors with Data Saver or "reduce motion" switched on.
 * - Fades in only once it is actually playing; if a phone refuses to autoplay
 *   (e.g. iPhone Low Power Mode) the hero photo underneath simply stays.
 */
export function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = () => setShouldLoad(true);
    if (document.readyState === "complete") {
      const id = window.setTimeout(start, 300);
      return () => window.clearTimeout(id);
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!shouldLoad || !video) return;
    // Set muted as a property too: some mobile browsers only honour that for autoplay.
    video.muted = true;
    video.play().catch(() => {
      // Autoplay blocked: keep showing the photo.
    });
  }, [shouldLoad]);

  return (
    <video
      ref={ref}
      className={cn(
        "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
        playing ? "opacity-100" : "opacity-0",
      )}
      src={shouldLoad ? src : undefined}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay
      preload="none"
      disablePictureInPicture
      aria-hidden="true"
      onPlaying={() => setPlaying(true)}
    />
  );
}
