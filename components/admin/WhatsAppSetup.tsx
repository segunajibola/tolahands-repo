import { CheckCircle2, Circle } from "lucide-react";
import type { whatsappStatus } from "@/lib/whatsapp";

type Status = ReturnType<typeof whatsappStatus>;

function Step({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      {done ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" /> : <Circle size={17} className="mt-0.5 shrink-0 text-[color:var(--ink-muted)]" />}
      <div className="font-sans text-sm text-[color:var(--ink)]">{children}</div>
    </li>
  );
}

const code = "rounded bg-[color:var(--purple-soft)] px-1.5 py-0.5 text-xs text-[color:var(--purple-deep)]";

/** Setup checklist for the WhatsApp Cloud API. Open by default until everything is in place. */
export function WhatsAppSetup({ status, siteUrl }: { status: Status; siteUrl: string }) {
  const ready = status.canSend && status.canListTemplates && status.alertRecipients.length > 0 && status.webhookReady;
  return (
    <details open={!ready} className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
      <summary className="cursor-pointer font-serif text-xl text-[color:var(--purple-deep)]">
        WhatsApp setup {ready ? <span className="font-sans text-sm text-emerald-700">· all set</span> : <span className="font-sans text-sm text-amber-700">· needs attention</span>}
      </summary>
      <ol className="mt-4 flex flex-col gap-3">
        <Step done={status.canSend}>
          Connect a WhatsApp number to the Cloud API in Meta Business (use a spare SIM, not the number you chat on), then add{" "}
          <code className={code}>WHATSAPP_ACCESS_TOKEN</code> and <code className={code}>WHATSAPP_PHONE_NUMBER_ID</code> in Vercel.
        </Step>
        <Step done={status.canListTemplates}>
          Add <code className={code}>WHATSAPP_BUSINESS_ACCOUNT_ID</code> so this page can list your approved templates.
        </Step>
        <Step done={status.alertRecipients.length > 0}>
          Add the team numbers that get booking alerts in <code className={code}>WHATSAPP_ALERT_TO</code> (comma-separated).
          {status.alertRecipients.length > 0 && (
            <span className="block text-xs text-[color:var(--ink-muted)]">Currently: {status.alertRecipients.map((n) => `+${n}`).join(", ")}</span>
          )}
        </Step>
        <Step done={false}>
          In WhatsApp Manager, create a <strong>Utility</strong> template named <code className={code}>{status.bookingTemplate}</code> (language{" "}
          <code className={code}>{status.templateLanguage}</code>) with this body, and wait for approval:
          <pre className="mt-2 overflow-x-auto rounded-xl bg-[color:var(--purple-soft)]/40 p-3 text-xs whitespace-pre-wrap">
            {"New booking request from {{1}} ({{2}}).\nEvent: {{3}} on {{4}}.\nGuests: {{5}}. Budget: {{6}}.\nOpen the admin to follow up."}
          </pre>
        </Step>
        <Step done={status.webhookReady}>
          For delivery reports and &ldquo;STOP&rdquo; replies, set the webhook in your Meta app to{" "}
          <code className={code}>{siteUrl}/api/whatsapp/webhook</code>, subscribe to <code className={code}>messages</code>, and add{" "}
          <code className={code}>WHATSAPP_APP_SECRET</code> and <code className={code}>WHATSAPP_VERIFY_TOKEN</code> in Vercel.
        </Step>
        <Step done={false}>
          For offers, create <strong>Marketing</strong> templates (e.g. a Christmas package). Use <code className={code}>{"{{1}}"}</code> for the
          customer&rsquo;s first name, and add a &ldquo;Stop promotions&rdquo; quick-reply button so people can opt out.
        </Step>
      </ol>
    </details>
  );
}
