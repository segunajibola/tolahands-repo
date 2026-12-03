"use client";

import { AlertTriangle } from "lucide-react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-red-200 bg-white px-6 py-14 text-center">
      <AlertTriangle className="text-red-600" size={28} />
      <h1 className="font-serif text-2xl text-[color:var(--purple-deep)]">Something went wrong loading this page</h1>
      <p className="max-w-md font-sans text-sm text-[color:var(--ink-muted)]">
        {error.message || "Please try again. If it keeps happening, check the Supabase project is running."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-full bg-[color:var(--purple)] px-6 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)]"
      >
        Try again
      </button>
    </div>
  );
}
