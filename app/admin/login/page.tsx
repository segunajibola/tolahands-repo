import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layout/Logo";
import { LoginForm } from "@/components/admin/LoginForm";
import { getSessionUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next } = await searchParams;
  const user = await getSessionUser();
  if (user?.isAdmin) redirect(safeNext(next));

  return (
    <main className="flex min-h-svh items-center justify-center bg-[color:var(--purple-soft)]/30 px-4 py-12">
      <div className="w-full max-w-sm rounded-3xl border border-[color:var(--border-soft)] bg-white p-8 shadow-sm">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-6 text-center font-serif text-3xl text-[color:var(--purple-deep)]">Admin sign in</h1>
        <p className="mt-2 text-center font-sans text-sm text-[color:var(--ink-muted)]">
          For the TolaHands team only.
        </p>
        <LoginForm next={typeof next === "string" ? next : undefined} />
      </div>
    </main>
  );
}
