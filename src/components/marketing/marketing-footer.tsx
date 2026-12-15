"use client";

import Link from "next/link";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";

import { Logo } from "@/components/marketing/marketing-nav";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#how", label: "How it works" },
      { href: "/#workspace", label: "Workspace" },
      { href: "/pricing", label: "Pricing" },
      { href: "/register", label: "Start free" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/learn/system-design", label: "System design" },
      { href: "/learn/ai-engineering", label: "AI engineering" },
      { href: "/learn/rag-engineering", label: "RAG engineering" },
      { href: "/map", label: "Knowledge map" },
      { href: "/connect", label: "MCP for agents" },
    ],
  },
  {
    title: "Read",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/guides/building-a-second-brain", label: "Second brain guide" },
      { href: "/compare/notion-vs-engineeros", label: "vs Notion" },
      { href: "/compare/obsidian-vs-engineeros", label: "vs Obsidian" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "https://github.com/KunjShah95/EngineerOS", label: "GitHub" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

/**
 * Footer. The wordmark is the one playful thing on the page: a warm light
 * follows the cursor across the letters.
 */
export function MarketingFooter() {
  const x = useMotionValue(-1000);
  const y = useMotionValue(-1000);
  const light = useMotionTemplate`radial-gradient(18rem circle at ${x}px ${y}px, var(--brand), transparent 70%)`;

  return (
    <footer className="overflow-hidden border-t border-border-subtle/70">
      <div className="mx-auto w-full max-w-6xl border-x border-border-subtle/70 px-4 pt-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div>
            <Link href="/" aria-label="EngineerOS home" className="inline-block rounded focus-visible:outline-2 focus-visible:outline-brand">
              <Logo />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-secondary">
              The memory layer for engineering work. Decisions, notes and tasks that remember why.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="font-mono text-[11px] tracking-wider text-faint uppercase">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-sm text-secondary transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col justify-between gap-2 border-t border-border-subtle pt-6 font-mono text-[11px] text-faint sm:flex-row">
          <p>© 2026 EngineerOS</p>
          <p>Built by Kunj Shah, in the browser.</p>
        </div>

        <div
          aria-hidden
          className="relative mt-6 select-none"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            x.set(e.clientX - r.left);
            y.set(e.clientY - r.top);
          }}
          onPointerLeave={() => {
            x.set(-1000);
            y.set(-1000);
          }}
        >
          <p className="translate-y-[18%] text-center font-serif-display text-[clamp(4rem,17vw,13.5rem)] leading-none tracking-[-0.05em] text-[color:color-mix(in_oklab,var(--text-primary)_6%,transparent)]">
            EngineerOS
          </p>
          <motion.p
            style={{ backgroundImage: light }}
            className="pointer-events-none absolute inset-0 translate-y-[18%] bg-clip-text text-center font-serif-display text-[clamp(4rem,17vw,13.5rem)] leading-none tracking-[-0.05em] text-transparent"
          >
            EngineerOS
          </motion.p>
        </div>
      </div>
    </footer>
  );
}
