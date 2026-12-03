/**
 * Server-side admin authorization. Call requireAdmin() at the top of every
 * admin page, layout and Server Action. proxy.ts only redirects early for a
 * smoother experience; it is not the security boundary.
 *
 * getUser() re-validates the session with Supabase on every call (unlike
 * getSession(), which trusts the cookie), so it can't be spoofed. Admin status
 * comes from public.is_admin(), the same check the RLS policies use.
 */
import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AdminUser = { id: string; email: string };

/** The signed-in user and whether they are an admin. Cached per request. */
export const getSessionUser = cache(async () => {
  if (!publicEnv.hasSupabase) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error) console.error("[auth] is_admin check failed:", error.message);
  return { id: user.id, email: user.email ?? "", isAdmin: isAdmin === true };
});

/**
 * Signed-in admins only. Signed-out visitors go to the admin login page;
 * signed-in non-admins get a 404 so the admin area isn't advertised.
 */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (!user.isAdmin) notFound();
  return { id: user.id, email: user.email };
}

/** Only allow same-site relative redirects (prevents open redirects via ?next=). */
export function safeNext(next: unknown, fallback = "/admin"): string {
  return typeof next === "string" && next.startsWith("/admin") && !next.startsWith("//") && !next.includes("\\")
    ? next
    : fallback;
}
