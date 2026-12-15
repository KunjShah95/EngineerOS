"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check, GitMerge, GitPullRequest, Scale } from "lucide-react";

import { Frame, SectionHeading } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Sticky scroll: the copy on the left advances, the picture on the right
 * swaps. Three steps, because that is how many the product actually has.
 */

const STEPS = [
  {
    n: "01",
    title: "Capture without filing anything",
    body: "Link a repo and every merged PR becomes a searchable note, with links to the tasks it closed. Paste a ChatGPT, Claude or Slack thread and it is saved the same way. Nobody has to remember to write it down.",
    visual: CaptureVisual,
  },
  {
    n: "02",
    title: "Distil it into a decision record",
    body: "Each capture is turned into a short record: what was decided, the context that forced it, the alternatives you rejected, the trade-offs, and when to revisit. If no AI key is set, no record is invented.",
    visual: DistilVisual,
  },
  {
    n: "03",
    title: "Get reminded before you re-decide",
    body: "Start typing a new task and related past decisions appear under the title. When a new decision contradicts an old one, the old one is flagged for review, so “add Redis” never quietly undoes “no Redis”.",
    visual: RecallVisual,
  },
];

export function LandingHow() {
  const [active, setActive] = useState(0);

  return (
    <section id="how" className="scroll-mt-16">
      <Frame className="px-4 py-20 sm:px-8 md:py-32">
        <Reveal>
          <SectionHeading
            eyebrow="How it works"
            title={
              <>
                Your PRs already explain the system.{" "}
                <em className="font-light text-brand-text italic">Nobody can find them.</em>
              </>
            }
            body="Decisions get made in pull requests and chat threads, then disappear. EngineerOS keeps them where you'll trip over them at the right moment."
          />
        </Reveal>

        <div className="mt-16 grid gap-12 lg:mt-20 lg:grid-cols-2 lg:gap-16">
          <ol className="space-y-16 lg:space-y-0">
            {STEPS.map((step, i) => {
              const Visual = step.visual;
              return (
                <motion.li
                  key={step.n}
                  onViewportEnter={() => setActive(i)}
                  viewport={{ margin: "-45% 0px -45% 0px" }}
                  className="lg:flex lg:min-h-[60vh] lg:items-center"
                >
                  <div
                    className={cn(
                      "border-l pl-6 transition-colors duration-300",
                      active === i ? "border-brand" : "border-border-subtle"
                    )}
                  >
                    <p className="font-mono text-xs text-faint">{step.n}</p>
                    <h3
                      className={cn(
                        "mt-3 text-2xl font-medium tracking-tight transition-colors duration-300",
                        active === i ? "text-foreground" : "text-foreground lg:text-faint"
                      )}
                    >
                      {step.title}
                    </h3>
                    <p className="mt-3 max-w-md text-base leading-relaxed text-secondary">{step.body}</p>
                    {/* Mobile and tablet: the visual sits under its own step. */}
                    <div className="mt-8 lg:hidden">
                      <Visual />
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-[calc(50vh-13rem)] h-[26rem]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.18 } }}
                  transition={{ duration: 0.4, ease: ease.out }}
                  className="h-full"
                >
                  {(() => {
                    const Visual = STEPS[active].visual;
                    return <Visual />;
                  })()}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </Frame>
    </section>
  );
}

/* ---------- Visuals: coded, not screenshots ---------- */

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative h-full min-h-[22rem] overflow-hidden rounded-2xl bg-surface p-1.5 shadow-frame", className)}>
      <div className="relative h-full overflow-hidden rounded-lg border border-border-subtle bg-base p-6">
        <div
          aria-hidden
          className="bg-blueprint pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
        />
        <div className="relative h-full">{children}</div>
      </div>
    </div>
  );
}

export function CaptureVisual() {
  return (
    <Panel>
      <div className="flex h-full flex-col justify-between gap-6">
        <div className="rounded-lg border border-border-subtle bg-surface p-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#8957e5]/15 px-2 py-0.5 font-medium text-[#a371f7]">
              <GitMerge className="size-3" strokeWidth={2} /> Merged
            </span>
            <span className="font-mono text-faint">acme/platform #214</span>
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">Replace Redis session store with signed cookies</p>
          <p className="mt-1 text-xs leading-relaxed text-secondary">
            Redis only held sessions and failover logged users out twice. Moves sessions to Postgres. Closes #198.
          </p>
        </div>

        {/* Connector with light travelling down it */}
        <svg aria-hidden viewBox="0 0 40 60" className="mx-auto h-20 w-10 overflow-visible" fill="none">
          <path d="M20 0 C 20 20, 20 40, 20 60" stroke="var(--border-default)" strokeWidth={1} />
          <motion.path
            d="M20 0 C 20 20, 20 40, 20 60"
            stroke="var(--brand)"
            strokeWidth={1.5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="0.25 0.75"
            initial={{ strokeDashoffset: 0.25 }}
            animate={{ strokeDashoffset: -1 }}
            transition={{ duration: 1.6, ease: "linear", repeat: Infinity, repeatDelay: 0.6 }}
          />
        </svg>

        <div className="rounded-lg border border-brand/30 bg-brand/[0.06] p-4">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="text-brand-text">Note created · Decisions</span>
            <span className="text-faint">indexed</span>
          </div>
          <p className="mt-2 text-sm text-foreground">PR #214 · Replace Redis session store</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["#auth", "#infra", "→ Task #198"].map((t) => (
              <span key={t} className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] text-secondary">
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}

const RECORD = [
  ["Decision", "Store sessions in Postgres behind signed cookies."],
  ["Context", "Redis held only sessions; failover caused two mass logouts."],
  ["Rejected", "Redis Sentinel · managed Redis with replicas"],
  ["Trade-off", "~4 ms extra on cold requests"],
  ["Revisit", "If auth p95 exceeds 40 ms"],
];

export function DistilVisual() {
  return (
    <Panel>
      <div className="flex items-center gap-2">
        <Scale className="size-4 text-brand-text" strokeWidth={1.5} />
        <p className="text-sm font-medium text-foreground">Decision record</p>
        <span className="ml-auto font-mono text-[10px] text-faint">from PR #214</span>
      </div>
      <dl className="mt-5 divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
        {RECORD.map(([k, v], i) => (
          <motion.div
            key={k}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, delay: 0.1 + i * 0.08, ease: ease.out }}
            className="grid grid-cols-[5.5rem_1fr] gap-3 px-4 py-3"
          >
            <dt className="font-mono text-[11px] text-faint">{k}</dt>
            <dd className="text-[13px] leading-snug text-foreground">{v}</dd>
          </motion.div>
        ))}
      </dl>
    </Panel>
  );
}

export function RecallVisual() {
  return (
    <Panel>
      <p className="font-mono text-[11px] text-faint">New task</p>
      <div className="mt-2 flex items-center gap-2 rounded-lg border border-border-default bg-surface px-3 py-2.5">
        <GitPullRequest className="size-4 text-faint" strokeWidth={1.5} />
        <span className="text-sm text-foreground">Add Redis cache for sessions</span>
        <span aria-hidden className="h-4 w-px animate-pulse bg-foreground" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.35, ease: ease.out }}
        className="mt-3 rounded-lg border border-brand/30 bg-brand/[0.06] p-3"
      >
        <p className="font-mono text-[10px] tracking-wider text-brand-text uppercase">Decided before, check first</p>
        <p className="mt-1.5 text-[13px] text-foreground">Store sessions in Postgres behind signed cookies</p>
        <p className="mt-0.5 font-mono text-[10px] text-faint">PR #214 · Mar 4 · semantic match 0.86</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.6, ease: ease.out }}
        className="mt-6 rounded-lg border border-border-subtle bg-surface p-3"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-3.5 text-warning" strokeWidth={1.5} />
          <p className="text-xs font-medium text-foreground">Needs review</p>
          <span className="ml-auto font-mono text-[10px] text-faint">/decisions</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-secondary">
          “Postgres as the job queue” may be reversed by a newer decision.
        </p>
        <div className="mt-3 flex gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-surface-hover px-2 py-1 text-[11px] text-foreground">
            <Check className="size-3" strokeWidth={2} /> Mark superseded
          </span>
          <span className="rounded-md px-2 py-1 text-[11px] text-faint">Dismiss</span>
        </div>
      </motion.div>
    </Panel>
  );
}
