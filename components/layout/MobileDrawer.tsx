"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { navLinks } from "@/lib/data";

export function MobileDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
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
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col gap-2 bg-[color:var(--ivory)] px-6 py-8 shadow-xl"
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
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={onClose}
                className="rounded-lg px-3 py-3 font-sans text-base text-[color:var(--ink)] transition-colors hover:bg-[color:var(--purple-soft)]"
              >
                {link.label}
              </a>
            ))}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
