"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Check } from "lucide-react";

import { PLANS, PLAN_ORDER } from "@/lib/saas/plans";
import { cn } from "@/lib/utils";

/**
 * Plans, read from lib/saas/plans: the same module that enforces the limits,
 * so this grid can't promise something the product doesn't do.
 */

type Period = "monthly" | "annual";

function Digit({ d }: { d: number }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.6em] overflow-hidden">
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col items-center"
        initial={false}
        animate={{ y: `${-d}em` }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className="h-[1em] leading-none">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/** Each digit is a 0–9 column that slides to its value. */
function SlidingNumber({ value }: { value: number }) {
  const digits = String(value).split("").map(Number);
  return (
    <span className="inline-flex items-start leading-none tabular-nums" aria-hidden>
      {digits.map((d, i) => (
        <Digit key={digits.length - i} d={d} />
      ))}
    </span>
  );
}

export function PlanGrid() {
  const [period, setPeriod] = useState<Period>("monthly");

  return (
    <div>
      <div className="flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
        <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-lg bg-surface p-1 shadow-frame">
          {(["monthly", "annual"] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={period === p}
              onClick={() => setPeriod(p)}
              className={cn(
                "relative rounded-md px-4 py-1.5 text-sm capitalize transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand",
                period === p ? "text-foreground" : "text-faint hover:text-secondary"
              )}
            >
              {period === p ? (
                <motion.span
                  layoutId="period-pill"
                  transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  className="absolute inset-0 rounded-md bg-elevated shadow-frame"
                />
              ) : null}
              <span className="relative">
                {p}
                {p === "annual" ? (
                  <span className="ml-1.5 font-mono text-[10px] normal-case text-brand-text">2 months free</span>
                ) : null}
              </span>
            </button>
          ))}
        </div>
        <p className="text-sm text-secondary">Every plan includes the full daily loop and the Claude connector.</p>
      </div>

      <div className="mt-8 grid gap-3 lg:grid-cols-3">
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id];
          const featured = id === "pro";
          const amount = period === "annual" ? plan.price.annual : plan.price.monthly;
          const unit = plan.price.monthly === 0 ? "forever" : period === "annual" ? "/ year" : "/ month";
          return (
            <div
              key={id}
              className={cn(
                "relative flex flex-col rounded-2xl p-1.5",
                featured
                  ? "bg-brand/[0.09] shadow-[0_0_0_1px_color-mix(in_srgb,var(--brand)_45%,transparent),0_30px_60px_-30px_color-mix(in_srgb,var(--brand)_35%,transparent)]"
                  : "bg-surface/60 shadow-frame"
              )}
            >
              <div className={cn("flex flex-1 flex-col rounded-lg p-6", featured ? "bg-base" : "bg-base/60")}>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-medium text-foreground">{plan.name}</h3>
                  {featured ? (
                    <span className="rounded bg-brand px-1.5 py-0.5 font-mono text-[10px] font-medium text-brand-ink uppercase">
                      Recommended
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-secondary">{plan.tagline}</p>

                <p className="mt-8 flex items-baseline gap-2">
                  <span className="sr-only">{`$${amount} ${unit}`}</span>
                  <span className="flex items-start font-serif-display text-5xl tracking-tight text-foreground" aria-hidden>
                    <span className="mr-0.5 text-3xl leading-none text-faint">$</span>
                    <SlidingNumber value={amount} />
                  </span>
                  <span className="text-sm text-faint" aria-hidden>
                    {unit}
                  </span>
                </p>
                <p className="mt-2 min-h-5 text-xs text-faint">{plan.bestFor}</p>

                <ul className="mt-6 flex-1 space-y-2.5 border-t border-border-subtle pt-6">
                  {plan.highlights.map((h) => (
                    <li key={h} className="flex gap-2.5 text-sm text-secondary">
                      <Check
                        className={cn("mt-0.5 size-4 shrink-0", featured ? "text-brand-text" : "text-faint")}
                        strokeWidth={1.5}
                      />
                      {h}
                    </li>
                  ))}
                </ul>

                <Link
                  href={
                    plan.price.monthly === 0
                      ? "/register"
                      : `/register?next=${encodeURIComponent(`/settings?section=billing&upgrade=${id}&interval=${period === "annual" ? "year" : "month"}`)}`
                  }
                  className={cn(
                    "mt-8 inline-flex h-11 items-center justify-center rounded-lg text-sm font-medium transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                    featured
                      ? "bg-brand text-brand-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]"
                      : "bg-elevated text-foreground shadow-frame hover:bg-surface-hover"
                  )}
                >
                  {plan.price.monthly === 0 ? "Start free" : `Get ${plan.name}`}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
