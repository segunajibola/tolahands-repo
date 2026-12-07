"use client";

import { useActionState, useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { FieldMessage, Label, fieldClasses } from "@/components/ui/FormField";
import { changePassword, type PasswordState } from "@/lib/actions/account";
import { cn } from "@/lib/utils";

const MIN = 10;

function PasswordField({
  id,
  label,
  autoComplete,
  error,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  autoComplete: string;
  error?: string;
  hint?: string;
  onChange?: (value: string) => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          required
          maxLength={200}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-message` : undefined}
          onChange={(e) => onChange?.(e.target.value)}
          className={cn(fieldClasses, "pr-12")}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[color:var(--ink-muted)] hover:bg-[color:var(--purple-soft)]"
        >
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

export function ChangePasswordForm() {
  const notify = useToast();
  const [next, setNext] = useState("");
  // React clears the (uncontrolled) password inputs after each submit; keep the checklist in step.
  const [state, action, pending] = useActionState<PasswordState, FormData>(async (prev, formData) => {
    const result = await changePassword(prev, formData);
    setNext("");
    return result;
  }, {});

  useEffect(() => {
    if (state.message) notify({ ok: Boolean(state.ok), message: state.message });
  }, [state, notify]);

  const checks = [
    { label: `At least ${MIN} characters`, met: next.length >= MIN },
    { label: "A letter and a number", met: /[a-zA-Z]/.test(next) && /\d/.test(next) },
  ];

  return (
    <form action={action} className="flex flex-col gap-5">
      <PasswordField id="current" label="Current password" autoComplete="current-password" error={state.fieldErrors?.current} />
      <PasswordField id="next" label="New password" autoComplete="new-password" error={state.fieldErrors?.next} onChange={setNext} />
      <ul className="-mt-2 flex flex-col gap-1 font-sans text-xs" aria-label="Password requirements">
        {checks.map((check) => (
          <li key={check.label} className={check.met ? "text-emerald-700" : "text-[color:var(--ink-muted)]"}>
            {check.met ? "✓" : "•"} {check.label}
          </li>
        ))}
      </ul>
      <PasswordField id="confirm" label="Confirm new password" autoComplete="new-password" error={state.fieldErrors?.confirm} />

      {state.ok === false && state.message && !state.fieldErrors && (
        <p role="alert" className="font-sans text-sm text-red-600">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 self-start rounded-full bg-[color:var(--purple)] px-7 py-3 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
      >
        {pending && <Loader2 size={16} className="animate-spin" />}
        {pending ? "Changing..." : "Change password"}
      </button>
    </form>
  );
}
