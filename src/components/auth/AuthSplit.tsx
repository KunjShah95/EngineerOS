"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { BrandMark } from "@/components/brand/BrandMark";
import { CaptureVisual, DistilVisual, RecallVisual } from "@/components/marketing/landing-how";
import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Capture", line: "A merged PR becomes a searchable note.", Visual: CaptureVisual },
  { label: "Distil", line: "The note becomes a decision record.", Visual: DistilVisual },
  { label: "Recall", line: "It finds you before you decide again.", Visual: RecallVisual },
];

/**
 * Auth pages: the form on the left, the product on the right. The right
 * panel steps through the three things EngineerOS does, so the wait to sign
 * in is spent showing the value, not a gradient.
 */
export function AuthSplit({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduce || paused) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), 4200);
    return () => clearTimeout(t);
  }, [step, reduce, paused]);

  const { Visual } = STEPS[step];

  return (
    <main className="grid min-h-dvh bg-base text-foreground lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link
          href="/"
          aria-label="EngineerOS home"
          className="flex w-fit items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <BrandMark />
          <span className="text-sm font-semibold tracking-tight">EngineerOS</span>
        </Link>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        {footer ? <div className="text-center text-sm text-secondary">{footer}</div> : null}
      </div>

      <aside
        aria-label="What EngineerOS does"
        className="relative hidden overflow-hidden p-2 lg:block"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="relative flex h-full flex-col overflow-hidden rounded-2xl bg-surface p-10 shadow-card">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 -bottom-40 size-[36rem] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--accent)_14%,transparent),transparent)]"
          />
          <p className="label-mono">Engineering memory</p>
          <h2 className="mt-4 max-w-md font-serif-display text-4xl leading-[1.05] tracking-[-0.03em]">
            Remember <em className="font-light text-[color:var(--brand-text)] italic">why</em> you built it that way.
          </h2>

          <div className="relative mt-10 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(4px)", transition: { duration: 0.16 } }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto h-[24rem] max-w-md"
              >
                <Visual />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="relative mt-8 grid grid-cols-3 gap-3" role="tablist" aria-label="Steps">
            {STEPS.map((s, i) => (
              <button
                key={s.label}
                type="button"
                role="tab"
                aria-selected={i === step}
                onClick={() => setStep(i)}
                className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <span className="block h-0.5 overflow-hidden rounded-full bg-border-default">
                  {i === step ? (
                    <motion.span
                      key={`${step}-${paused}`}
                      className="block h-full bg-accent"
                      initial={{ width: reduce || paused ? "100%" : "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: reduce || paused ? 0 : 4.2, ease: "linear" }}
                    />
                  ) : null}
                </span>
                <span
                  className={cn(
                    "mt-3 block font-mono text-[11px] tracking-wider uppercase transition-colors",
                    i === step ? "text-foreground" : "text-faint group-hover:text-secondary"
                  )}
                >
                  {s.label}
                </span>
                <span className="mt-1 block text-xs leading-snug text-secondary">{s.line}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>
    </main>
  );
}
