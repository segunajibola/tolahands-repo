import type { Metadata } from "next";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { ContactDetailsForm } from "@/components/admin/ContactDetailsForm";
import { getAdminSettings } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Contact Details" };

export default async function AdminContactPage() {
  await requireAdmin();
  const settings = await getAdminSettings();
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <AdminHeading
        title="Contact Details"
        description="Phone numbers, WhatsApp, email, address and opening hours. Changes appear everywhere on the website as soon as you save."
      />
      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-6">
        <ContactDetailsForm settings={settings} />
      </section>
    </div>
  );
}
