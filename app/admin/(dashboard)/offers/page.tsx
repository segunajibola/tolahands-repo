import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { CampaignForm } from "@/components/admin/CampaignForm";
import { OffersTabs } from "@/components/admin/OffersTabs";
import { WhatsAppSetup } from "@/components/admin/WhatsAppSetup";
import { getCampaigns, getSubscribedCount } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { listMarketingTemplates, whatsappStatus } from "@/lib/whatsapp";
import { estimateCost, formatCost } from "@/lib/whatsapp-templates";

export const metadata: Metadata = { title: "WhatsApp Offers" };
/** Sending a campaign happens inside a Server Action on this page; allow it time to finish. */
export const maxDuration = 300;

const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });

export default async function OffersPage() {
  await requireAdmin();
  const status = whatsappStatus();
  const [subscribed, campaigns, templates] = await Promise.all([
    getSubscribedCount(),
    getCampaigns(20),
    status.canListTemplates ? listMarketingTemplates() : Promise.resolve({ templates: [], error: null }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <AdminHeading
        title="WhatsApp Offers"
        description="Send seasonal offers to customers who opted in. These are paid WhatsApp messages (about ₦80 each), so each campaign shows its cost before you send."
      >
        <OffersTabs active="/admin/offers" />
      </AdminHeading>

      <WhatsAppSetup status={status} siteUrl={publicEnv.siteUrl} />

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
        <h2 className="flex items-center gap-2 font-serif text-xl text-[color:var(--purple-deep)]">
          <Megaphone size={20} className="text-[color:var(--purple)]" /> New campaign
        </h2>
        <div className="mt-4">
          {!status.canSend || !status.canListTemplates ? (
            <p className="font-sans text-sm text-[color:var(--ink-muted)]">Finish the WhatsApp setup above to send offers.</p>
          ) : templates.error ? (
            <p className="rounded-xl bg-red-50 px-4 py-3 font-sans text-sm text-red-800">Couldn&rsquo;t load your templates from WhatsApp: {templates.error}</p>
          ) : (
            <CampaignForm templates={templates.templates} subscribed={subscribed} canTest={status.alertRecipients.length > 0} />
          )}
        </div>
        {subscribed === 0 && (
          <p className="mt-3 font-sans text-sm text-[color:var(--ink-muted)]">
            Nobody is on the offers list yet.{" "}
            <Link href="/admin/offers/contacts" className="text-[color:var(--purple)] underline">
              Add past customers
            </Link>{" "}
            or wait for customers to tick the offers box on the booking form.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
        <h2 className="font-serif text-xl text-[color:var(--purple-deep)]">Past campaigns</h2>
        {campaigns.length === 0 ? (
          <p className="py-6 font-sans text-sm text-[color:var(--ink-muted)]">No campaigns sent yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[40rem] font-sans text-sm">
              <thead>
                <tr className="border-b border-[color:var(--border-soft)] text-left text-xs uppercase tracking-wide text-[color:var(--ink-muted)]">
                  <th className="py-2 pr-4 font-medium">Campaign</th>
                  <th className="py-2 pr-4 font-medium">Sent</th>
                  <th className="py-2 pr-4 text-right font-medium">Delivered</th>
                  <th className="py-2 pr-4 text-right font-medium">Read</th>
                  <th className="py-2 pr-4 text-right font-medium">Failed</th>
                  <th className="py-2 text-right font-medium">Cost (est.)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--border-soft)]">
                {campaigns.map((c) => {
                  // "read" messages were delivered too; you pay per delivered message.
                  const delivered = c.stats.delivered + c.stats.read;
                  const accepted = c.recipient_count - c.stats.failed;
                  return (
                    <tr key={c.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[color:var(--ink)]">{c.name}</p>
                        <p className="text-xs text-[color:var(--ink-muted)]">
                          {c.template_name} · {c.status === "sending" ? "Sending…" : c.status === "failed" ? "Failed" : `${accepted} of ${c.recipient_count} accepted`}
                        </p>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-[color:var(--ink-muted)]">{dateTime.format(new Date(c.created_at))}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{delivered}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{c.stats.read}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">{c.stats.failed}</td>
                      <td className="py-3 text-right whitespace-nowrap tabular-nums">{formatCost(estimateCost(delivered || accepted))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!status.webhookReady && (
              <p className="mt-3 font-sans text-xs text-[color:var(--ink-muted)]">
                Delivered/read counts need the webhook (setup step 5). Until then, cost is estimated from accepted messages.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
