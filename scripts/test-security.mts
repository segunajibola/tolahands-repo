/**
 * End-to-end security and workflow checks against the real Supabase project.
 *
 *   npm run test:security                 # database + storage checks
 *   npm run dev   (in another terminal)   # also enables the /api/reviews checks
 *
 * Covers: what anonymous visitors, signed-in non-admins and admins can read
 * and write (RLS + storage policies), the "new reviews are always pending"
 * rule, the review API's validation, and the approve → visible workflow.
 * Creates temporary users/rows tagged "SECTEST" and removes them afterwards.
 */
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const baseUrl = (process.env.TEST_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
if (!url || !anonKey || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
  process.exit(1);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, serviceKey, opts);
const anon = createClient(url, anonKey, opts);
const tag = `SECTEST ${randomUUID().slice(0, 8)}`;
// 1×1 transparent PNG
const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64"));

let passed = 0;
let failed = 0;
const cleanupUsers: string[] = [];
const cleanupFiles: { bucket: string; path: string }[] = [];

function check(name: string, condition: boolean, detail?: unknown) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`);
  }
}

async function signedInClient(email: string, password: string) {
  const client = createClient(url, anonKey, opts);
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  return client;
}

async function tempUser(admin: boolean) {
  const email = `sectest-${randomUUID().slice(0, 8)}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  cleanupUsers.push(data.user.id);
  if (admin) {
    const { error: adminError } = await service.from("admins").insert({ user_id: data.user.id });
    if (adminError) throw adminError;
  }
  return signedInClient(email, password);
}

async function writeDenied(client: SupabaseClient, label: string) {
  const insertReview = await client.from("reviews").insert({ full_name: tag, body: "Should never be stored.", event_year: 2025, status: "approved" });
  check(`${label}: cannot insert reviews`, Boolean(insertReview.error), insertReview.error?.message ?? "insert succeeded");

  const update = await client.from("reviews").update({ status: "approved" }).eq("status", "pending").select("id");
  check(`${label}: cannot approve reviews`, Boolean(update.error) || update.data?.length === 0, update.data?.length);

  const del = await client.from("reviews").delete().neq("id", "00000000-0000-0000-0000-000000000000").select("id");
  check(`${label}: cannot delete reviews`, Boolean(del.error) || del.data?.length === 0, del.data?.length);

  const gallery = await client.from("gallery_images").insert({ storage_path: `2026/${randomUUID()}.png`, is_published: true });
  check(`${label}: cannot add gallery images`, Boolean(gallery.error), gallery.error?.message ?? "insert succeeded");

  const galleryUpdate = await client.from("gallery_images").update({ is_published: true }).eq("is_published", false).select("id");
  check(`${label}: cannot publish gallery images`, Boolean(galleryUpdate.error) || galleryUpdate.data?.length === 0, galleryUpdate.data?.length);

  const galleryDelete = await client.from("gallery_images").delete().neq("id", "00000000-0000-0000-0000-000000000000").select("id");
  check(`${label}: cannot delete gallery images`, Boolean(galleryDelete.error) || galleryDelete.data?.length === 0, galleryDelete.data?.length);

  const content = await client.from("site_content").upsert({ key: "home.intro", value: "hacked" });
  check(`${label}: cannot edit site content`, Boolean(content.error), content.error?.message ?? "upsert succeeded");

  const bookingRead = await client.from("bookings").select("id");
  check(`${label}: cannot read bookings`, Boolean(bookingRead.error) || bookingRead.data?.length === 0, bookingRead.data?.length);

  const bookingInsert = await client.from("bookings").insert({ name: tag, phone: "08000000000", event_type: "Wedding", event_date: "2030-01-01" });
  check(`${label}: cannot insert bookings directly`, Boolean(bookingInsert.error), bookingInsert.error?.message ?? "insert succeeded");

  const bookingUpdate = await client.from("bookings").update({ status: "confirmed" }).neq("id", "00000000-0000-0000-0000-000000000000").select("id");
  check(`${label}: cannot change bookings`, Boolean(bookingUpdate.error) || bookingUpdate.data?.length === 0, bookingUpdate.data?.length);

  const serviceInsert = await client.from("services").insert({ title: tag });
  check(`${label}: cannot add services`, Boolean(serviceInsert.error), serviceInsert.error?.message ?? "insert succeeded");
  const serviceUpdate = await client.from("services").update({ price_from: "₦1" }).neq("id", "00000000-0000-0000-0000-000000000000").select("id");
  check(`${label}: cannot change services or prices`, Boolean(serviceUpdate.error) || serviceUpdate.data?.length === 0, serviceUpdate.data?.length);
  const phoneEdit = await client.from("site_content").upsert({ key: "contact.phones", value: "09000000000" });
  check(`${label}: cannot change contact numbers`, Boolean(phoneEdit.error), phoneEdit.error?.message ?? "upsert succeeded");

  const contactsRead = await client.from("marketing_contacts").select("id").limit(5);
  check(`${label}: cannot read offer contacts`, Boolean(contactsRead.error) || contactsRead.data?.length === 0, contactsRead.data?.length);
  const contactInsert = await client.from("marketing_contacts").insert({ phone: "2349000000002", name: tag });
  check(`${label}: cannot add offer contacts`, Boolean(contactInsert.error), contactInsert.error?.message ?? "insert succeeded");
  const campaignRead = await client.from("campaigns").select("id").limit(5);
  check(`${label}: cannot read campaigns`, Boolean(campaignRead.error) || campaignRead.data?.length === 0, campaignRead.data?.length);
  const campaignInsert = await client.from("campaigns").insert({ name: tag, template_name: "x", template_language: "en" });
  check(`${label}: cannot create campaigns`, Boolean(campaignInsert.error), campaignInsert.error?.message ?? "insert succeeded");

  const makeAdmin = await client.from("admins").insert({ user_id: "00000000-0000-0000-0000-000000000000" });
  check(`${label}: cannot add admins`, Boolean(makeAdmin.error), makeAdmin.error?.message ?? "insert succeeded");

  for (const bucket of ["gallery", "review-photos"]) {
    const upload = await client.storage.from(bucket).upload(`2026/${randomUUID()}.png`, PNG, { contentType: "image/png" });
    check(`${label}: cannot upload to ${bucket}`, Boolean(upload.error), upload.data);
    const list = await client.storage.from(bucket).list("2026");
    check(`${label}: cannot list ${bucket}`, Boolean(list.error) || list.data?.length === 0, list.data?.length);
  }

  const { data: isAdmin } = await client.rpc("is_admin");
  check(`${label}: is_admin() is false`, isAdmin === false, isAdmin);
}

try {
  // ------------------------------------------------------------ setup
  // A pending review and an unpublished image to probe visibility with.
  const { data: seededReview, error: seedError } = await service
    .from("reviews")
    .insert({ full_name: tag, event_type: "Wedding", body: "Pending review for security tests.", event_year: 2026, status: "approved" })
    .select("id, status")
    .single();
  if (seedError) throw seedError;
  check("trigger: a review inserted without an admin session is forced to 'pending'", seededReview.status === "pending", seededReview.status);

  const { data: seededBooking, error: bookingSeedError } = await service
    .from("bookings")
    .insert({ name: tag, phone: "08000000000", event_type: "Wedding", event_date: "2030-01-01" })
    .select("id, status")
    .single();
  if (bookingSeedError) throw bookingSeedError;
  check("bookings start as 'new'", seededBooking.status === "new", seededBooking.status);

  const hiddenPath = `2026/${randomUUID()}.png`;
  await service.storage.from("gallery").upload(hiddenPath, PNG, { contentType: "image/png" });
  cleanupFiles.push({ bucket: "gallery", path: hiddenPath });
  const { data: hiddenImage, error: hiddenError } = await service
    .from("gallery_images")
    .insert({ storage_path: hiddenPath, title: tag, is_published: false })
    .select("id")
    .single();
  if (hiddenError) throw hiddenError;

  // ------------------------------------------------------------ anonymous
  console.log("\nAnonymous visitor");
  const reviews = await anon.from("reviews").select("id, status");
  check("reads reviews without error", !reviews.error, reviews.error?.message);
  check("only sees approved reviews", (reviews.data ?? []).every((r) => r.status === "approved"), reviews.data?.map((r) => r.status));
  check("does not see the pending test review", !(reviews.data ?? []).some((r) => r.id === seededReview.id));

  const gallery = await anon.from("gallery_images").select("id, is_published");
  check("only sees published gallery images", (gallery.data ?? []).every((g) => g.is_published), gallery.error?.message);
  check("does not see the hidden test image", !(gallery.data ?? []).some((g) => g.id === hiddenImage.id));

  const admins = await anon.from("admins").select("user_id");
  check("cannot read the admins list", (admins.data ?? []).length === 0, admins.data?.length);

  const signUp = await anon.auth.signUp({ email: `sectest-${randomUUID().slice(0, 8)}@example.com`, password: `${randomUUID()}Aa1!` });
  if (signUp.data.user) cleanupUsers.push(signUp.data.user.id);
  if (signUp.error?.code === "signup_disabled") check("public sign-ups are disabled", true);
  else console.log(`  ! public sign-ups look ENABLED (${signUp.error?.message ?? "account created"}) — turn them off in Authentication → Sign In / Providers. Not a data risk: new accounts aren't admins.`);

  await writeDenied(anon, "anon");

  // ------------------------------------------------------------ signed-in non-admin
  console.log("\nSigned-in user who is not an admin");
  const user = await tempUser(false);
  const userReviews = await user.from("reviews").select("id, status");
  check("only sees approved reviews", (userReviews.data ?? []).every((r) => r.status === "approved"));
  await writeDenied(user, "non-admin");

  // ------------------------------------------------------------ admin
  console.log("\nAdmin");
  const admin = await tempUser(true);
  const { data: adminIsAdmin } = await admin.rpc("is_admin");
  check("is_admin() is true", adminIsAdmin === true, adminIsAdmin);

  const pendingForAdmin = await admin.from("reviews").select("id").eq("id", seededReview.id);
  check("can read pending reviews", pendingForAdmin.data?.length === 1, pendingForAdmin.error?.message);

  const approve = await admin.from("reviews").update({ status: "approved" }).eq("id", seededReview.id).select("status, reviewed_at").single();
  check("can approve a review", approve.data?.status === "approved" && Boolean(approve.data?.reviewed_at), approve.error?.message);
  const visible = await anon.from("reviews").select("id").eq("id", seededReview.id);
  check("approved review becomes visible to visitors", visible.data?.length === 1);

  const reject = await admin.from("reviews").update({ status: "rejected" }).eq("id", seededReview.id).select("status").single();
  check("can reject a review", reject.data?.status === "rejected", reject.error?.message);
  const hiddenAgain = await anon.from("reviews").select("id").eq("id", seededReview.id);
  check("rejected review is hidden from visitors", hiddenAgain.data?.length === 0);

  const adminBookings = await admin.from("bookings").select("id").eq("id", seededBooking.id);
  check("can read booking requests", adminBookings.data?.length === 1, adminBookings.error?.message);
  const confirm = await admin.from("bookings").update({ status: "confirmed", admin_notes: "Deposit paid" }).eq("id", seededBooking.id).select("status").single();
  check("can update a booking status and notes", confirm.data?.status === "confirmed", confirm.error?.message);

  const newService = await admin.from("services").insert({ title: tag, price_from: "₦1,000,000", is_active: false }).select("id").single();
  check("can add a service", !newService.error, newService.error?.message);
  const hiddenService = await anon.from("services").select("id").eq("title", tag);
  check("hidden services are not shown to visitors", hiddenService.data?.length === 0);
  const showService = await admin.from("services").update({ is_active: true }).eq("title", tag).select("id");
  check("can show a service", showService.data?.length === 1, showService.error?.message);
  const visibleService = await anon.from("services").select("price_from").eq("title", tag);
  check("visible service and its price reach visitors", visibleService.data?.[0]?.price_from === "₦1,000,000");

  const contact = await admin.from("marketing_contacts").insert({ phone: "2349000000001", name: tag, source: "manual" }).select("id").single();
  check("can add an offers contact", !contact.error, contact.error?.message);
  const unsubscribe = await admin.from("marketing_contacts").update({ opted_out_at: new Date().toISOString() }).eq("name", tag).select("id");
  check("can unsubscribe an offers contact", unsubscribe.data?.length === 1, unsubscribe.error?.message);
  const badContact = await admin.from("marketing_contacts").insert({ phone: "08012345678", name: tag, source: "manual" });
  check("contacts must be stored in international format", Boolean(badContact.error), "local-format number accepted");
  const campaign = await admin.from("campaigns").insert({ name: tag, template_name: "sectest", template_language: "en" }).select("id").single();
  check("can record a campaign", !campaign.error, campaign.error?.message);
  const followup = await admin.from("bookings").update({ thanked_at: new Date().toISOString(), anniversary_sent_year: 2026 }).eq("id", seededBooking.id).select("id");
  check("can tick off booking follow-ups", followup.data?.length === 1, followup.error?.message);

  const adminPath = `2026/${randomUUID()}.png`;
  const adminUpload = await admin.storage.from("gallery").upload(adminPath, PNG, { contentType: "image/png" });
  check("can upload to the gallery bucket", !adminUpload.error, adminUpload.error?.message);
  if (!adminUpload.error) cleanupFiles.push({ bucket: "gallery", path: adminPath });

  const badType = await admin.storage.from("gallery").upload(`2026/${randomUUID()}.png`, new TextEncoder().encode("not an image"), { contentType: "text/plain" });
  check("bucket rejects non-image uploads", Boolean(badType.error), badType.data);

  const publish = await admin.from("gallery_images").update({ is_published: true }).eq("id", hiddenImage.id).select("id");
  check("can publish a gallery image", publish.data?.length === 1, publish.error?.message);
  const nowVisible = await anon.from("gallery_images").select("id").eq("id", hiddenImage.id);
  check("published image becomes visible to visitors", nowVisible.data?.length === 1);

  const adminDelete = await admin.from("gallery_images").delete().eq("id", hiddenImage.id).select("storage_path");
  check("can delete a gallery image", adminDelete.data?.length === 1, adminDelete.error?.message);
  const removeFile = await admin.storage.from("gallery").remove([hiddenPath]);
  check("can delete its storage file", !removeFile.error && (removeFile.data?.length ?? 0) === 1, removeFile.error?.message);

  // ------------------------------------------------------------ review API
  console.log(`\nReview API (${baseUrl}/api/reviews)`);
  const reachable = await fetch(`${baseUrl}/submit-review`).then((r) => r.ok).catch(() => false);
  if (!reachable) {
    console.log("  - skipped: start the site with `npm run dev` to include these checks");
  } else {
    const post = (fields: Record<string, string | Blob>) => {
      const form = new FormData();
      for (const [key, value] of Object.entries(fields)) form.append(key, value);
      return fetch(`${baseUrl}/api/reviews`, { method: "POST", body: form });
    };
    const apiName = `${tag} API`;
    const valid = { fullName: apiName, eventType: "Birthday", body: "Lovely work from the whole team!", eventYear: "2025", rating: "5" };

    const invalid = await post({ ...valid, body: "short" });
    check("rejects invalid input (400)", invalid.status === 400, invalid.status);

    const fakeImage = await post({ ...valid, photo: new File([new TextEncoder().encode("<script>alert(1)</script>")], "x.jpg", { type: "image/jpeg" }) });
    check("rejects a fake image file (400)", fakeImage.status === 400, fakeImage.status);

    const honeypot = await post({ ...valid, fullName: `${apiName} bot`, website: "http://spam.example" });
    const botRow = await service.from("reviews").select("id").eq("full_name", `${apiName} bot`);
    check("honeypot submissions are silently dropped", honeypot.ok && botRow.data?.length === 0, botRow.data?.length);

    const ok = await post({ ...valid, status: "approved", photo: new File([PNG], "me.png", { type: "image/png" }) });
    check("accepts a valid review with photo", ok.ok, await ok.clone().text());
    const stored = await service.from("reviews").select("id, status, photo_path").eq("full_name", apiName).maybeSingle();
    check("stored as 'pending' even when the request says 'approved'", stored.data?.status === "pending", stored.data?.status);
    check("photo saved to storage", Boolean(stored.data?.photo_path));
    if (stored.data?.photo_path) cleanupFiles.push({ bucket: "review-photos", path: stored.data.photo_path });
    const publicView = await anon.from("reviews").select("id").eq("full_name", apiName);
    check("new submission is not visible publicly", publicView.data?.length === 0);

    console.log(`
Booking API (${baseUrl}/api/booking)`);
    const bookingName = `${tag} Booking`;
    const book = (body: Record<string, string>) =>
      fetch(`${baseUrl}/api/booking`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const validBooking = { name: bookingName, phone: "08012345678", eventType: "Wedding", eventDate: "2030-06-15", eventTheme: "Timeless Luxury", guestSize: "100-200", budget: "₦1M - ₦3M", additionalInfo: "Garden reception" };

    const pastDate = await book({ ...validBooking, eventDate: "2020-01-01" });
    check("rejects a date in the past (400)", pastDate.status === 400, pastDate.status);
    const badPhone = await book({ ...validBooking, phone: "abc" });
    check("rejects an invalid phone number (400)", badPhone.status === 400, badPhone.status);

    const bookingOk = await book({ ...validBooking, status: "confirmed", offersOptIn: true } as unknown as Record<string, string>);
    check("accepts a valid booking", bookingOk.ok, await bookingOk.clone().text());
    const savedBooking = await service.from("bookings").select("status, event_experience").eq("name", bookingName).maybeSingle();
    check("booking saved to the database as 'new'", savedBooking.data?.status === "new", savedBooking.data);
    const anonBooking = await anon.from("bookings").select("id").eq("name", bookingName);
    check("saved booking is not visible publicly", (anonBooking.data ?? []).length === 0);
    await new Promise((resolve) => setTimeout(resolve, 2000)); // opt-in is saved just after the response
    const optIn = await service.from("marketing_contacts").select("phone, source, opted_out_at").eq("name", bookingName).maybeSingle();
    check("ticking the offers box adds the customer to the offers list", optIn.data?.phone === "2348012345678" && !optIn.data?.opted_out_at, optIn.data);

    console.log(`\nWhatsApp webhook (${baseUrl}/api/whatsapp/webhook)`);
    const unsigned = await fetch(`${baseUrl}/api/whatsapp/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ from: "2348012345678", type: "text", text: { body: "STOP" } }] } }] }] }),
    });
    check("rejects unsigned webhook calls (401)", unsigned.status === 401, unsigned.status);
    const forged = await fetch(`${baseUrl}/api/whatsapp/webhook`, { method: "POST", headers: { "x-hub-signature-256": `sha256=${"0".repeat(64)}` }, body: "{}" });
    check("rejects a forged signature (401)", forged.status === 401, forged.status);
    const badVerify = await fetch(`${baseUrl}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=123`);
    check("rejects verification with the wrong token (403)", badVerify.status === 403, badVerify.status);
  }
} catch (error) {
  failed++;
  console.error("\nTest run stopped:", error instanceof Error ? error.message : error);
} finally {
  await service.from("reviews").delete().like("full_name", "SECTEST%");
  await service.from("gallery_images").delete().like("title", "SECTEST%");
  await service.from("bookings").delete().like("name", "SECTEST%");
  await service.from("services").delete().like("title", "SECTEST%");
  await service.from("marketing_contacts").delete().like("name", "SECTEST%");
  await service.from("campaigns").delete().like("name", "SECTEST%");
  for (const { bucket, path } of cleanupFiles) await service.storage.from(bucket).remove([path]);
  for (const id of cleanupUsers) await service.auth.admin.deleteUser(id);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
