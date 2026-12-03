import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { signOut } from "@/lib/actions/auth";

/** Every page in here is admin-only: requireAdmin() runs on the server for each request. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="flex min-h-svh flex-col bg-[color:var(--background)] lg:flex-row">
      <aside className="border-b border-[color:var(--border-soft)] bg-white lg:sticky lg:top-0 lg:flex lg:h-svh lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4 lg:py-6">
          <Logo />
          <span className="rounded-full bg-[color:var(--purple-soft)] px-2.5 py-1 font-sans text-[0.65rem] font-semibold uppercase tracking-widest text-[color:var(--purple-deep)]">
            Admin
          </span>
        </div>
        <AdminNav />
        <div className="hidden flex-col gap-2 border-t border-[color:var(--border-soft)] px-5 py-4 lg:mt-auto lg:flex">
          <p className="truncate font-sans text-xs text-[color:var(--ink-muted)]" title={admin.email}>
            {admin.email}
          </p>
          <Link href="/" target="_blank" className="flex items-center gap-2 font-sans text-sm text-[color:var(--purple)] hover:underline">
            <ExternalLink size={15} /> View website
          </Link>
          <form action={signOut}>
            <button type="submit" className="flex items-center gap-2 font-sans text-sm text-[color:var(--ink-muted)] hover:text-red-600">
              <LogOut size={15} /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">{children}</main>
        <div className="flex items-center justify-between border-t border-[color:var(--border-soft)] px-4 py-4 lg:hidden">
          <Link href="/" target="_blank" className="flex items-center gap-2 font-sans text-sm text-[color:var(--purple)]">
            <ExternalLink size={15} /> View website
          </Link>
          <form action={signOut}>
            <button type="submit" className="flex items-center gap-2 font-sans text-sm text-[color:var(--ink-muted)]">
              <LogOut size={15} /> Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
