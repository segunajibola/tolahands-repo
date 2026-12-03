import type { Metadata } from "next";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { ContentForm } from "@/components/admin/ContentForm";
import { getSavedContent } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_FIELDS } from "@/lib/content-fields";

export const metadata: Metadata = { title: "Content" };

export default async function AdminContentPage() {
  await requireAdmin();
  const saved = await getSavedContent();
  const fields = CONTENT_FIELDS.map((field) => ({
    key: field.key,
    label: field.label,
    help: field.help,
    defaultValue: field.defaultValue,
    value: saved[field.key] ?? field.defaultValue,
  }));

  return (
    <div className="flex flex-col gap-6">
      <AdminHeading
        title="Content"
        description="Edit key text on the website. Changes go live as soon as you save. Clear a field to go back to the original wording."
      />
      <ContentForm fields={fields} />
    </div>
  );
}
