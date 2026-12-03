import type { Metadata } from "next";
import { ToastProvider } from "@/components/admin/Toast";

// Admin pages must never be prerendered or cached: every request is checked
// against the signed-in session and rendered fresh.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | TolaHands Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
