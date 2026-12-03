/**
 * SERVER-ONLY secrets. Importing this file from a Client Component fails the
 * build (thanks to "server-only"), so secrets can never reach the browser.
 */
import "server-only";

export const serverEnv = {
  /** Bypasses Row Level Security — only for trusted server code (review submissions). */
  get supabaseServiceRoleKey() {
    const value = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!value) throw new Error("Missing server environment variable SUPABASE_SERVICE_ROLE_KEY. See .env.example.");
    return value;
  },
};
