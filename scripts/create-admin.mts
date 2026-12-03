/**
 * Create an admin account (or give an existing account admin rights):
 *
 *   npm run admin:create -- owner@example.com
 *   npm run admin:create -- owner@example.com --revoke
 *
 * A new account gets a strong random password, printed once: sign in at
 * /admin/login and keep it in a password manager. Public sign-ups are off, so
 * this script (service-role key from .env.local) is the only way to add an
 * admin. There is deliberately no way to do it from the website.
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
const revoke = process.argv.includes("--revoke");
if (!email || !email.includes("@")) {
  console.error("Usage: npm run admin:create -- you@example.com [--revoke]");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  process.exit(1);
}
const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUserId(): Promise<string | undefined> {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email);
    if (match) return match.id;
    if (data.users.length < 1000) return undefined;
  }
}

let userId = await findUserId();

if (revoke) {
  if (userId) {
    const { error } = await db.from("admins").delete().eq("user_id", userId);
    if (error) throw error;
  }
  console.log(`${email} no longer has admin access.`);
  process.exit(0);
}

let password: string | undefined;
if (!userId) {
  password = randomBytes(15).toString("base64url");
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  userId = data.user.id;
}

const { error } = await db.from("admins").upsert({ user_id: userId }, { onConflict: "user_id" });
if (error) throw error;

console.log(`${email} is now an admin. Sign in at /admin/login.`);
if (password) {
  console.log(`\nTemporary password (shown once): ${password}`);
  console.log("Change it from the Supabase dashboard (Authentication → Users) or keep it in a password manager.");
}
