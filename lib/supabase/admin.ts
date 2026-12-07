/**
 * Service-role Supabase client: BYPASSES Row Level Security.
 *
 * Server-only. Used only by trusted server code that has already validated
 * its input: /api/reviews (always stored as 'pending'), /api/booking, the
 * booking WhatsApp alert, and the WhatsApp webhook (delivery statuses and
 * offer opt-outs). Admin pages do NOT use it; they act through the admin's
 * own session.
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
