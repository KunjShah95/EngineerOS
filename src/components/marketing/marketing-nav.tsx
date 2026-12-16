"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

const links = [
  { href: "/product", label: "Product" },
  { href: "/use-cases", label: "Use cases" },
  { href: "/connect", label: "Claude" },
  { href: "/pricing", label: "Pricing" },
];

function isActive(pathname: string, href: string) {
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(href + "/");
}

/** The prompt mark: the product is a thing you type into. */
export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="flex size-6 items-center justify-center rounded-md bg-brand font-mono text-[11px] leading-none font-semibold text-brand-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]"
      >
        &gt;_
      </span>
      <span className="text-sm font-semibold tracking-tight text-foreground">EngineerOS</span>
    </span>
  );
}

/**
 * Floating nav. It tightens into a pill once you scroll, so it takes less of
 * the page while you read and is still one move away.
 */
export function MarketingNav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className="fixed inset-x-0 top-3 z-50 px-3">
        <motion.div
          initial={false}
          animate={{ maxWidth: scrolled ? 760 : 1152 }}
          transition={{ type: "spring", stiffness: 260, damping: 34 }}
          className={cn(
            "mx-auto flex h-14 items-center gap-2 rounded-xl px-3 transition-[background-color,box-shadow] duration-300",
            scrolled || open ? "bg-elevated/80 shadow-lift backdrop-blur-xl" : "bg-transparent"
          )}
        >
          <Link
            href="/"
            aria-label="EngineerOS home"
            className="rounded-md px-1 py-1 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <Logo />
          </Link>

          <nav aria-label="Main" className="mx-auto hidden items-center md:flex">
            {links.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand",
                    active ? "text-foreground" : "text-secondary hover:text-foreground"
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <ThemeToggle />
            <Link
              href="/login"
              className="hidden rounded-md px-3 py-1.5 text-sm text-secondary transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand sm:block"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="hidden h-9 items-center rounded-lg bg-brand px-3.5 text-sm font-medium text-brand-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[background-color,transform] duration-150 hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:inline-flex"
            >
              Start free
            </Link>
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpenAt(open ? null : pathname)}
              className="flex size-9 items-center justify-center rounded-md text-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand md:hidden"
            >
              {open ? <X className="size-5" strokeWidth={1.5} /> : <Menu className="size-5" strokeWidth={1.5} />}
            </button>
          </div>
        </motion.div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
            transition={{ duration: 0.2, ease: ease.out }}
            className="fixed inset-x-3 top-[4.75rem] z-40 origin-top rounded-xl bg-elevated p-2 shadow-lift md:hidden"
          >
            <nav aria-label="Mobile" className="flex flex-col">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpenAt(null)}
                  className="rounded-lg px-3 py-3 text-base text-foreground hover:bg-surface-hover"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border-subtle pt-3">
              <Link
                href="/login"
                onClick={() => setOpenAt(null)}
                className="flex h-11 items-center justify-center rounded-lg bg-surface text-sm text-foreground shadow-frame"
              >
                Log in
              </Link>
              <Link
                href="/register"
                onClick={() => setOpenAt(null)}
                className="flex h-11 items-center justify-center rounded-lg bg-brand text-sm font-medium text-brand-ink"
              >
                Start free
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
