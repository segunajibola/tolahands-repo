"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { MobileDrawer } from "@/components/layout/MobileDrawer";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { bookingHref, navLinks } from "@/lib/data";
import { cn, isActivePath } from "@/lib/utils";


export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 w-full border-b bg-[color:var(--background)] transition-shadow",
        scrolled
          ? "border-[color:var(--border-soft)] shadow-[0_4px_20px_-8px_rgba(40,20,60,0.18)]"
          : "border-transparent",
      )}
    >
      <Container className="flex h-20 items-center justify-between">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {navLinks
            .filter((link) => link.href !== "/")
            .map((link) => {
              const active = isActivePath(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative font-sans text-sm transition-colors hover:text-[color:var(--purple)]",
                    active ? "text-[color:var(--purple)]" : "text-[color:var(--ink)]",
                    active && "after:absolute after:-bottom-1.5 after:left-0 after:h-px after:w-full after:bg-[color:var(--gold)]",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
        </nav>

        <div className="hidden lg:block">
          <Button href={bookingHref} variant="solid" className="!py-2.5">
            Book Now
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          className="text-[color:var(--purple-deep)] lg:hidden"
        >
          <Menu size={26} />
        </button>
      </Container>

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} pathname={pathname} />
    </header>
  );
}
