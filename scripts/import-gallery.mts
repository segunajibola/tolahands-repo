/**
 * One-off: copy the photos currently in public/images (event-*.jpg/png) into
 * the Supabase `gallery` bucket and publish them, so the live gallery starts
 * with the same photos. After this, manage everything from /admin.
 *
 *   npm run gallery:import            # only runs while the gallery is empty
 *   npm run gallery:import -- --force # import again anyway
 */
import { readdir, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  process.exit(1);
}
const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const { count, error: countError } = await db.from("gallery_images").select("id", { count: "exact", head: true });
if (countError) throw countError;
if ((count ?? 0) > 0 && !process.argv.includes("--force")) {
  console.log(`The gallery already has ${count} image(s); nothing imported. Use --force to import anyway.`);
  process.exit(0);
}

const dir = path.join(process.cwd(), "public", "images");
// event-01 and event-02 are used for the homepage hero and About photo.
const files = (await readdir(dir))
  .filter((f) => /^event-\d+\.(jpe?g|png)$/i.test(f) && !/^event-0[12]\./.test(f))
  .sort();

const types: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
const year = new Date().getFullYear();
let order = 1;

for (const file of files) {
  const ext = file.split(".").pop()!.toLowerCase();
  const storagePath = `${year}/${randomUUID()}.${ext === "jpeg" ? "jpg" : ext}`;
  const bytes = await readFile(path.join(dir, file));
  if (bytes.byteLength > 10 * 1024 * 1024) {
    console.warn(`Skipped ${file}: over 10 MB.`);
    continue;
  }
  const { error: uploadError } = await db.storage
    .from("gallery")
    .upload(storagePath, bytes, { contentType: types[ext], cacheControl: "31536000", upsert: false });
  if (uploadError) {
    console.error(`Upload failed for ${file}: ${uploadError.message}`);
    continue;
  }
  const { error } = await db
    .from("gallery_images")
    .insert({ storage_path: storagePath, is_published: true, sort_order: order++ });
  if (error) {
    console.error(`Saving ${file} failed: ${error.message}`);
    await db.storage.from("gallery").remove([storagePath]);
    continue;
  }
  console.log(`Imported ${file}`);
}
console.log("Done. Add titles and categories from /admin/gallery.");
