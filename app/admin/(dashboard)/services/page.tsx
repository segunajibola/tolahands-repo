import type { Metadata } from "next";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { PricingForm } from "@/components/admin/PricingForm";
import { ServicesManager } from "@/components/admin/ServicesManager";
import { getAdminServices, getAdminSettings } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Services & Pricing" };

export default async function AdminServicesPage() {
  await requireAdmin();
  const [services, settings] = await Promise.all([getAdminServices(), getAdminSettings()]);

  return (
    <div className="flex flex-col gap-8">
      <AdminHeading
        title="Services & Pricing"
        description="Services appear on the homepage and Services page in this order. Hidden services stay saved but aren't shown."
      />

      <section className="flex flex-col gap-4">
        <h2 className="font-serif text-2xl text-[color:var(--purple-deep)]">Services</h2>
        <ServicesManager services={services} />
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-[color:var(--border-soft)] bg-white p-6">
        <div>
          <h2 className="font-serif text-2xl text-[color:var(--purple-deep)]">Package pricing</h2>
          <p className="mt-1 font-sans text-sm text-[color:var(--ink-muted)]">The pricing panel on the Services page and the deposit note beside the booking form.</p>
        </div>
        <PricingForm startingFrom={settings.startingFrom} pricingNote={settings.pricingNote} deposit={settings.deposit} />
      </section>
    </div>
  );
}
