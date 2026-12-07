"use client";

import { useTransition } from "react";
import { Check, MessageCircle, Undo2 } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { setAnniversarySent, setThanked, type FollowupResult } from "@/lib/actions/followups";
import { cn } from "@/lib/utils";

type Props = {
  bookingId: string;
  kind: "thank_you" | "anniversary";
  /** Anniversary year this reminder is for. */
  year?: number;
  name: string;
  details: string;
  badge?: { text: string; tone: "soon" | "late" | "neutral" };
  whatsappHref: string;
  done?: boolean;
  doneLabel?: string;
  compact?: boolean;
};

const badgeTone = {
  soon: "bg-amber-100 text-amber-900",
  late: "bg-red-100 text-red-800",
  neutral: "bg-[color:var(--purple-soft)] text-[color:var(--purple-deep)]",
};

/** One checklist row: open WhatsApp with the message ready, then tick it off. */
export function FollowupItem({ bookingId, kind, year, name, details, badge, whatsappHref, done = false, doneLabel, compact = false }: Props) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();

  function mark(value: boolean) {
    startTransition(async () => {
      try {
        const result: FollowupResult =
          kind === "thank_you" ? await setThanked(bookingId, value) : await setAnniversarySent(bookingId, value ? (year ?? null) : null);
        notify(result);
      } catch {
        notify({ ok: false, message: "Something went wrong. Please refresh and try again." });
      }
    });
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", compact ? "" : "py-3", pending && "opacity-60")}>
      {!compact && (
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-sans text-sm font-medium text-[color:var(--ink)]">
            {name}
            {badge && <span className={cn("rounded-full px-2 py-0.5 text-xs font-normal", badgeTone[badge.tone])}>{badge.text}</span>}
          </p>
          <p className="font-sans text-sm text-[color:var(--ink-muted)]">{details}</p>
        </div>
      )}

      {done ? (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-sans text-sm text-emerald-700">
            <Check size={15} /> {doneLabel ?? "Sent"}
          </span>
          <button
            type="button"
            disabled={pending}
            onClick={() => mark(false)}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-sans text-xs text-[color:var(--ink-muted)] hover:bg-[color:var(--purple-soft)]"
          >
            <Undo2 size={13} /> Undo
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#25D366] px-4 py-2 font-sans text-sm text-[#128C7E] hover:bg-[#25D366] hover:text-white"
          >
            <MessageCircle size={15} /> {kind === "thank_you" ? "Send thank-you" : "Send anniversary message"}
          </a>
          <button
            type="button"
            disabled={pending}
            onClick={() => mark(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--purple)] px-4 py-2 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
          >
            <Check size={15} /> Mark as sent
          </button>
        </div>
      )}
    </div>
  );
}
