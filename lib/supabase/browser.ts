/**
 * Supabase client for Client Components. Anon key + the visitor's session, so
 * it can do exactly what Row Level Security allows. Used by the admin upload
 * form to send files straight to Storage (storage policies check is_admin()).
 */
import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export function createClient() {
  return createBrowserClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey);
}
