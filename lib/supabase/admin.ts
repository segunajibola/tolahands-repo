/**
 * Service-role Supabase client: BYPASSES Row Level Security.
 *
 * Server-only. Used in exactly one place: /api/reviews, to store a validated
 * customer review (always as 'pending') and its optional photo. Admin pages
 * do NOT use it; they act through the admin's own session.
 */
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import type { Database } from "@/types/database";

export function createServiceClient() {
  return createClient<Database>(publicEnv.supabaseUrl, serverEnv.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
