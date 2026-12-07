import type { Metadata } from "next";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { ContactsManager } from "@/components/admin/ContactsManager";
import { OffersTabs } from "@/components/admin/OffersTabs";
import { getMarketingContacts } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Offer contacts" };

export default async function OfferContactsPage() {
  await requireAdmin();
  const contacts = await getMarketingContacts();
  return (
    <div className="flex flex-col gap-6">
      <AdminHeading title="WhatsApp Offers" description="Customers who agreed to receive seasonal offers on WhatsApp.">
        <OffersTabs active="/admin/offers/contacts" />
      </AdminHeading>
      <ContactsManager contacts={contacts} />
    </div>
  );
}
