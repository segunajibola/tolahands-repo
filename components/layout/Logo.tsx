import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-3", className)}>
      <span
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-full border font-serif text-lg",
          light
            ? "border-white/60 text-white"
            : "border-[color:var(--purple)] text-[color:var(--purple)]",
        )}
      >
        TH
      </span>
      <span
        className={cn(
          "font-serif text-lg leading-none",
          light ? "text-white" : "text-[color:var(--purple-deep)]",
        )}
      >
        TolaHands
        <span className="block text-[0.6rem] font-sans font-medium uppercase tracking-[0.3em] opacity-70">
          Events
        </span>
      </span>
    </Link>
  );
}
