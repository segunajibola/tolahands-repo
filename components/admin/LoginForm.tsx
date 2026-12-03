"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { TextField } from "@/components/ui/FormField";
import { signIn, type LoginState } from "@/lib/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <form action={action} className="mt-8 flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? "/admin"} />
      <TextField id="email" label="Email" type="email" autoComplete="username" required defaultValue={state.email} />
      <TextField id="password" label="Password" type="password" autoComplete="current-password" required />
      {state.error && (
        <p role="alert" className="font-sans text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-[color:var(--purple)] px-7 py-3 font-sans text-sm font-medium text-white transition-colors hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
      >
        {pending && <Loader2 size={16} className="animate-spin" />}
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
