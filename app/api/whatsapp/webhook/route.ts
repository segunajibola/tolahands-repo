/**
 * WhatsApp webhook (Meta → this site).
 *
 *   GET  — Meta's one-time verification when you save the webhook URL.
 *   POST — delivery receipts (sent / delivered / read / failed) for offer
 *          messages, and incoming replies: "STOP" (or the template's
 *          "Stop promotions" button) removes the customer from the offers list.
 *
 * Every POST must carry Meta's X-Hub-Signature-256 header, an HMAC of the raw
 * body made with the app secret; anything else is rejected.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/admin";
import type { CampaignMessageStatus } from "@/types/database";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (expected && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === expected) {
    return new Response(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

function validSignature(rawBody: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"), "utf8");
  const received = Buffer.from(header.slice(7), "utf8");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

type StatusUpdate = { id: string; status: string; errors?: { code?: number; title?: string; message?: string; error_data?: { details?: string } }[] };
type IncomingMessage = { from: string; type: string; text?: { body?: string }; button?: { text?: string; payload?: string }; interactive?: { button_reply?: { title?: string } } };
type WebhookBody = { entry?: { changes?: { field?: string; value?: { statuses?: StatusUpdate[]; messages?: IncomingMessage[] } }[] }[] };

/** A status may only move forward (sent → delivered → read); failure can't undo a delivery. */
const EARLIER: Record<CampaignMessageStatus, CampaignMessageStatus[]> = {
  accepted: [],
  sent: ["accepted"],
  delivered: ["accepted", "sent"],
  read: ["accepted", "sent", "delivered"],
  failed: ["accepted", "sent"],
};

const STOP_WORDS = /^(stop|stop promotions|unsubscribe|opt out|remove me)\.?$/i;

export async function POST(request: Request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("x-hub-signature-256"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const supabase = createServiceClient();
  const tasks: PromiseLike<unknown>[] = [];

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      for (const update of value?.statuses ?? []) {
        const status = update.status as CampaignMessageStatus;
        if (!(status in EARLIER) || status === "accepted" || typeof update.id !== "string") continue;
        const err = update.errors?.[0];
        const error = err ? `(#${err.code ?? "?"}) ${err.error_data?.details || err.message || err.title || "Failed"}`.slice(0, 500) : null;
        tasks.push(
          supabase
            .from("campaign_messages")
            .update(status === "failed" ? { status, error } : { status })
            .eq("wa_message_id", update.id)
            .in("status", EARLIER[status]),
        );
      }

      for (const message of value?.messages ?? []) {
        const text = (message.text?.body ?? message.button?.text ?? message.interactive?.button_reply?.title ?? "").trim();
        if (!STOP_WORDS.test(text) || !/^\d{10,15}$/.test(message.from)) continue;
        tasks.push(
          supabase
            .from("marketing_contacts")
            .update({ opted_out_at: new Date().toISOString() })
            .eq("phone", message.from)
            .is("opted_out_at", null),
        );
      }
    }
  }

  const results = await Promise.allSettled(tasks);
  for (const result of results) {
    if (result.status === "rejected") console.error("[whatsapp webhook]", result.reason);
    else if ((result.value as { error?: { message: string } })?.error) console.error("[whatsapp webhook]", (result.value as { error: { message: string } }).error.message);
  }

  // Always 200 once the signature is valid, so Meta doesn't keep retrying.
  return new Response("OK", { status: 200 });
}
