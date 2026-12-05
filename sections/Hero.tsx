"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { HeroVideo } from "@/components/layout/HeroVideo";
import { bookingHref, business } from "@/lib/data";
import { blurFor } from "@/lib/image-placeholders";

const HERO_IMAGE = "/images/event-01.jpg";

export function Hero({ intro = business.description }: { intro?: string }) {
  return (
    <section className="relative flex min-h-[92svh] w-full items-center justify-center overflow-hidden">
      <div className="absolute inset-0">
        <Image
          src={HERO_IMAGE}
          alt="Elegant event decoration by TolaHands Events"
          fill
          priority
          placeholder="blur"
          blurDataURL={blurFor(HERO_IMAGE)}
          className="object-cover"
          sizes="100vw"
        />
        <HeroVideo src="/videos/hero.mp4" poster="/videos/hero-poster.jpg" />
        <div className="absolute inset-0 bg-gradient-to-b from-[color:var(--purple-deep)]/80 via-[color:var(--purple-deep)]/55 to-[color:var(--purple-deep)]/85" />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 px-6 py-24 text-center">
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="font-sans text-xs font-medium uppercase tracking-[0.35em] text-[color:var(--gold)]"
        >
          Est. {business.yearEstablished} · {business.tagline}
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="max-w-3xl font-serif text-5xl leading-tight text-white sm:text-6xl md:text-7xl"
        >
          {business.name}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="max-w-xl font-sans text-base text-white/85 sm:text-lg"
        >
          {intro}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45 }}
          className="mt-4 flex flex-col gap-4 sm:flex-row"
        >
          <Button href={bookingHref}>Book Your Event</Button>
          <Button variant="outline-light" href="/gallery">
            View Our Work
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
