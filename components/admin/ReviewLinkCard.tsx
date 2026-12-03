"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { reviewHref } from "@/lib/data";

const noopSubscribe = () => () => {};

/** The shareable /submit-review link, with copy and WhatsApp share buttons. */
export function ReviewLinkCard({ siteUrl }: { siteUrl: string }) {
  const notify = useToast();
  const [copied, setCopied] = useState(false);
  // Prefer the address the admin is actually using (e.g. the live domain).
  const origin = useSyncExternalStore(noopSubscribe, () => window.location.origin, () => siteUrl);
  const link = `${origin}${reviewHref}`;
  const message = `Thank you for celebrating with TolaHands Events! We'd love to hear about your experience. You can leave a review here: ${link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify({ ok: false, message: "Couldn't copy automatically. Select the link and copy it manually." });
    }
  }

  return (
    <div className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
      <h2 className="font-serif text-xl text-[color:var(--purple-deep)]">Customer review link</h2>
      <p className="mt-1 font-sans text-sm text-[color:var(--ink-muted)]">
        Send this to customers on WhatsApp or anywhere else. Their reviews arrive here as pending.
      </p>
      <p className="mt-4 break-all rounded-xl bg-[color:var(--purple-soft)]/40 px-4 py-3 font-mono text-sm text-[color:var(--purple-deep)]">
        {link}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-full bg-[color:var(--purple)] px-5 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)]"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Copied" : "Copy link"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#25D366] px-5 py-2.5 font-sans text-sm font-medium text-[#128C7E] hover:bg-[#25D366] hover:text-white"
        >
          <Share2 size={16} /> Share on WhatsApp
        </a>
      </div>
    </div>
  );
}
