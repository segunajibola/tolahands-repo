"use client";

import { useTransition, useState } from "react";
import { useToast } from "@/components/admin/Toast";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { savePricing } from "@/lib/actions/settings";

export function PricingForm({ startingFrom, pricingNote, deposit }: { startingFrom: string; pricingNote: string; deposit: string }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(formData: FormData) {
    startTransition(async () => {
      try {
        const result = await savePricing(formData);
        setErrors(result.fieldErrors ?? {});
        notify(result);
      } catch {
        notify({ ok: false, message: "Something went wrong. Please try again." });
      }
    });
  }

  return (
    <form action={submit} className="flex flex-col gap-4">
      <TextField
        id="startingFrom"
        label="Packages begin from"
        defaultValue={startingFrom}
        maxLength={40}
        required
        placeholder="e.g. ₦500,000"
        hint="Shown as “Packages begin from …” on the Services page."
        error={errors.startingFrom}
      />
      <TextAreaField id="pricingNote" label="Pricing note" defaultValue={pricingNote} maxLength={1500} rows={3} required hint="Shown under the starting price." error={errors.pricingNote} />
      <TextAreaField
        id="deposit"
        label="Deposit policy"
        defaultValue={deposit}
        maxLength={500}
        rows={2}
        required
        hint="Shown on the Services page and beside the booking form."
        error={errors.deposit}
      />
      <button type="submit" disabled={pending} className="self-start rounded-full bg-[color:var(--purple)] px-6 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60">
        {pending ? "Saving..." : "Save pricing"}
      </button>
    </form>
  );
}
