"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { FieldMessage, Label, TextField, fieldClasses } from "@/components/ui/FormField";
import { saveContactDetails } from "@/lib/actions/settings";
import type { BusinessSettings } from "@/lib/business-settings";
import { cn, toWhatsAppNumber } from "@/lib/utils";

const MAX_PHONES = 5;

export function ContactDetailsForm({ settings }: { settings: BusinessSettings }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phones, setPhones] = useState(() => settings.phones.map((value, i) => ({ key: `p${i}`, value })));
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);

  function submit(formData: FormData) {
    startTransition(async () => {
      try {
        const result = await saveContactDetails(formData);
        setErrors(result.fieldErrors ?? {});
        notify(result);
      } catch {
        notify({ ok: false, message: "Something went wrong. Please try again." });
      }
    });
  }

  const waDigits = toWhatsAppNumber(whatsapp);

  return (
    <form action={submit} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 font-sans text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--ink-muted)]">Phone numbers</legend>
        <p className="-mt-1 font-sans text-xs text-[color:var(--ink-muted)]">
          Shown on the Contact page, footer and booking form. The first number is used for the floating call button.
        </p>
        {phones.map((phone, index) => (
          <div key={phone.key} className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <input
                name="phones"
                type="tel"
                inputMode="tel"
                value={phone.value}
                onChange={(e) => setPhones((list) => list.map((p) => (p.key === phone.key ? { ...p, value: e.target.value } : p)))}
                aria-label={`Phone number ${index + 1}`}
                aria-invalid={errors[`phones.${index}`] ? true : undefined}
                placeholder="e.g. 08128530694"
                maxLength={20}
                className={cn(fieldClasses, "max-w-xs")}
              />
              {index === 0 && <span className="font-sans text-xs text-[color:var(--ink-muted)]">Main number</span>}
              {phones.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPhones((list) => list.filter((p) => p.key !== phone.key))}
                  aria-label={`Remove phone number ${index + 1}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[color:var(--ink-muted)] hover:bg-red-50 hover:text-red-600"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            {errors[`phones.${index}`] && <p className="font-sans text-xs text-red-600">{errors[`phones.${index}`]}</p>}
          </div>
        ))}
        {errors.phones && <p className="font-sans text-xs text-red-600">{errors.phones}</p>}
        {phones.length < MAX_PHONES && (
          <button
            type="button"
            onClick={() => setPhones((list) => [...list, { key: `p${Date.now()}`, value: "" }])}
            className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 font-sans text-sm font-medium text-[color:var(--purple)] hover:bg-[color:var(--purple-soft)]"
          >
            <Plus size={15} /> Add a number
          </button>
        )}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="whatsapp">WhatsApp number</Label>
        <input
          id="whatsapp"
          name="whatsapp"
          type="tel"
          inputMode="tel"
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          maxLength={20}
          required
          aria-invalid={errors.whatsapp ? true : undefined}
          aria-describedby="whatsapp-message"
          className={cn(fieldClasses, "max-w-xs")}
        />
        <FieldMessage
          id="whatsapp"
          error={errors.whatsapp}
          hint={waDigits.length >= 12 ? `WhatsApp buttons will open wa.me/${waDigits}` : "Used for every WhatsApp button on the site."}
        />
      </div>

      <TextField id="email" label="Email" type="email" defaultValue={settings.email} maxLength={120} required error={errors.email} />
      <TextField id="address" label="Address" defaultValue={settings.address} maxLength={200} required hint="Also used for the map on the Contact page." error={errors.address} />
      <TextField id="hours" label="Opening hours" defaultValue={settings.hours} maxLength={120} required placeholder="e.g. Sunday – Saturday, 9:00 AM – 7:00 PM" error={errors.hours} />

      <button type="submit" disabled={pending} className="self-start rounded-full bg-[color:var(--purple)] px-7 py-3 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60">
        {pending ? "Saving..." : "Save contact details"}
      </button>
    </form>
  );
}
