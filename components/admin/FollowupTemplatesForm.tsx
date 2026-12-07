"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/admin/Toast";
import { TextAreaField } from "@/components/ui/FormField";
import { saveFollowupTemplates } from "@/lib/actions/followups";
import { FOLLOWUP_PLACEHOLDERS } from "@/lib/whatsapp-templates";

export function FollowupTemplatesForm({ thankYou, anniversary }: { thankYou: string; anniversary: string }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(formData: FormData) {
    startTransition(async () => {
      try {
        const result = await saveFollowupTemplates(formData);
        setErrors(result.fieldErrors ?? {});
        notify(result);
      } catch {
        notify({ ok: false, message: "Something went wrong. Please try again." });
      }
    });
  }

  return (
    <form action={submit} className="flex flex-col gap-4">
      <p className="font-sans text-sm text-[color:var(--ink-muted)]">
        These fill in automatically for each customer. You can still change the text in WhatsApp before sending. Placeholders:{" "}
        {FOLLOWUP_PLACEHOLDERS.map((p) => (
          <code key={p} className="mr-1 rounded bg-[color:var(--purple-soft)] px-1.5 py-0.5 text-xs text-[color:var(--purple-deep)]">
            {p}
          </code>
        ))}
      </p>
      <TextAreaField id="thankYou" label="Thank-you message" defaultValue={thankYou} maxLength={1000} rows={4} required error={errors.thankYou} />
      <TextAreaField id="anniversary" label="Anniversary message" defaultValue={anniversary} maxLength={1000} rows={4} required error={errors.anniversary} />
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-[color:var(--purple)] px-6 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save messages"}
      </button>
    </form>
  );
}
