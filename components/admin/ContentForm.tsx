"use client";

import { useState, useTransition } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { TextAreaField } from "@/components/ui/FormField";
import { saveContent } from "@/lib/actions/admin";
import { CONTENT_MAX_LENGTH } from "@/lib/content-fields";

type Field = { key: string; label: string; help: string; defaultValue: string; value: string };

export function ContentForm({ fields }: { fields: Field[] }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, f.value])));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(formData: FormData) {
    startTransition(async () => {
      try {
        const result = await saveContent(formData);
        setErrors(result.fieldErrors ?? {});
        notify(result);
      } catch {
        notify({ ok: false, message: "Something went wrong. Please try again." });
      }
    });
  }

  return (
    <form action={submit} className="flex flex-col gap-5">
      {fields.map((field) => (
        <div key={field.key} className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
          <TextAreaField
            id={field.key}
            label={field.label}
            rows={4}
            maxLength={CONTENT_MAX_LENGTH}
            value={values[field.key]}
            onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
            error={errors[field.key]}
            hint={field.help}
          />
          {values[field.key] !== field.defaultValue && (
            <button
              type="button"
              onClick={() => setValues((v) => ({ ...v, [field.key]: field.defaultValue }))}
              className="mt-2 inline-flex items-center gap-1.5 font-sans text-xs text-[color:var(--purple)] hover:underline"
            >
              <RotateCcw size={13} /> Restore original wording
            </button>
          )}
        </div>
      ))}
      <div className="sticky bottom-4 flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-[color:var(--purple)] px-7 py-3 font-sans text-sm font-medium text-white shadow-lg hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" />}
          {pending ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
