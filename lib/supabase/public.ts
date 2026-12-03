/**
 * Anon Supabase client WITHOUT cookies, for public reads on the server
 * (approved reviews, published gallery images, site content). Because it never
 * reads cookies, public pages can be statically rendered and revalidated. RLS
 * limits it to public data.
 */
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export function createPublicClient() {
  return createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
