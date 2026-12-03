/**
 * Supabase client that acts AS THE SIGNED-IN USER (anon key + auth cookies),
 * for Server Components, Server Actions and Route Handlers.
 *
 * Admin pages and actions use this client too: every write policy checks
 * public.is_admin(), so the database refuses changes from anyone who isn't
 * in public.admins, even if a server check were ever missed.
 */
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components can't set cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  });
}
