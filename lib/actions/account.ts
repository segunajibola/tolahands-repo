"use server";

/**
 * Admin account actions: change password.
 *
 * The current password is checked with a separate, throwaway sign-in (so a
 * stolen unlocked laptop can't change it without knowing the password), then
 * the new password is set on the admin's own session and every OTHER session
 * (other phones/computers) is signed out.
 */
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { rateLimited } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type PasswordState = { ok?: boolean; message?: string; fieldErrors?: Record<string, string> };

const PASSWORD_MIN_LENGTH = 10;

const schema = z
  .object({
    current: z.string().min(1, "Enter your current password.").max(200),
    next: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
      .max(72, "Use 72 characters or fewer.")
      .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Include at least one letter and one number."),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "The new passwords don't match." })
  .refine((v) => v.next !== v.current, { path: ["next"], message: "Choose a password different from your current one." });

export async function changePassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const admin = await requireAdmin();

  const parsed = schema.safeParse({
    current: formData.get("current") ?? "",
    next: formData.get("next") ?? "",
    confirm: formData.get("confirm") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Please check the highlighted fields.", fieldErrors };
  }

  if (rateLimited(`password:${admin.id}`, 5, 15 * 60 * 1000)) {
    return { ok: false, message: "Too many attempts. Please wait 15 minutes and try again." };
  }

  // 1. Confirm the current password without touching the browser session.
  const verifier = createSupabaseClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: verifyError } = await verifier.auth.signInWithPassword({ email: admin.email, password: parsed.data.current });
  if (verifyError) {
    return { ok: false, message: "Your current password is incorrect.", fieldErrors: { current: "Incorrect password." } };
  }
  await verifier.auth.signOut({ scope: "local" });

  // 2. Set the new password on this session.
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.next });
  if (error) {
    console.error("[account] password update failed:", error.message);
    const weak = /weak|password should|at least/i.test(error.message);
    return {
      ok: false,
      message: weak ? `That password was rejected as too weak: ${error.message}` : "Your password couldn't be changed. Please try again.",
      fieldErrors: weak ? { next: "Choose a stronger password." } : undefined,
    };
  }

  // 3. Sign out every other device that was logged in with the old password.
  const { error: signOutError } = await supabase.auth.signOut({ scope: "others" });
  if (signOutError) console.error("[account] signing out other sessions failed:", signOutError.message);

  return { ok: true, message: "Password changed. Any other devices signed in to the admin have been signed out." };
}
