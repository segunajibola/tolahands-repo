"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { bookingHref, business } from "@/lib/data";

export function Hero({ intro = business.description }: { intro?: string }) {
  return (
    <section className="relative flex min-h-[92svh] w-full items-center justify-center overflow-hidden">
      <div className="absolute inset-0">
        <Image
          src="/images/event-01.png"
          alt="Elegant event decoration by TolaHands Events"
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src="/videos/hero.mov"
          poster="/images/event-01.png"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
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
