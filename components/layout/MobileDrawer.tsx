"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { bookingHref, navLinks, reviewHref } from "@/lib/data";
import { cn, isActivePath } from "@/lib/utils";


export function MobileDrawer({
  open,
  onClose,
  pathname,
}: {
  open: boolean;
  onClose: () => void;
  pathname: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/40"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col gap-2 overflow-y-auto bg-[color:var(--ivory)] px-6 py-8 shadow-xl"
          >
            <div className="mb-6 flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="text-[color:var(--purple-deep)]"
              >
                <X size={22} />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {navLinks.map((link) => {
                const active = isActivePath(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-lg px-3 py-3 font-sans text-base transition-colors hover:bg-[color:var(--purple-soft)]",
                      active ? "bg-[color:var(--purple-soft)]/70 text-[color:var(--purple)]" : "text-[color:var(--ink)]",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-6 flex flex-col gap-3" onClick={onClose}>
              <Button href={bookingHref}>Book Now</Button>
              <Button href={reviewHref} variant="outline">
                Leave a Review
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
