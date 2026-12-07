import type { Metadata } from "next";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Account" };

export default async function AdminAccountPage() {
  const admin = await requireAdmin();
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <AdminHeading title="Account" description="Manage your admin sign-in." />

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-6">
        <p className="font-sans text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--ink-muted)]">Signed in as</p>
        <p className="mt-1 break-all font-sans text-base text-[color:var(--ink)]">{admin.email}</p>
      </section>

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-6">
        <h2 className="font-serif text-2xl text-[color:var(--purple-deep)]">Change password</h2>
        <p className="mt-1 mb-6 font-sans text-sm text-[color:var(--ink-muted)]">
          After changing it, any other phone or computer signed in to the admin will be signed out.
        </p>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
