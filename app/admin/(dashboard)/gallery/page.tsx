import type { Metadata } from "next";
import { Upload } from "lucide-react";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { Button } from "@/components/ui/Button";
import { getAdminGallery, getCategories } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Gallery" };

export default async function AdminGalleryPage() {
  await requireAdmin();
  const [images, categories] = await Promise.all([getAdminGallery(), getCategories()]);

  return (
    <div className="flex flex-col gap-6">
      <AdminHeading
        title="Manage Gallery"
        description="Published images appear on the website in the order shown here. Hidden images stay saved but aren't shown."
      >
        <Button href="/admin/upload" className="self-start">
          <Upload size={16} /> Upload images
        </Button>
      </AdminHeading>
      <GalleryManager images={images} categories={categories} />
    </div>
  );
}
