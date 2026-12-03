import type { Metadata } from "next";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { UploadForm } from "@/components/admin/UploadForm";
import { getCategories } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Upload Images" };

export default async function AdminUploadPage() {
  await requireAdmin();
  const categories = await getCategories();
  return (
    <div className="flex flex-col gap-6">
      <AdminHeading
        title="Upload Images"
        description="Add several photos at once. They're resized for the web automatically and stored permanently in cloud storage."
      />
      <UploadForm categories={categories} />
    </div>
  );
}
