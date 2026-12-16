"use client";

import { useId, useState } from "react";
import { motion } from "motion/react";
import { MessageSquareText } from "lucide-react";

import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type UseCase = {
  id: string;
  tab: string;
  who: string;
  problem: string;
  steps: { title: string; body: string }[];
  ask: string;
  answer: string;
  sources: string[];
};

/**
 * Tabs over the use cases. Every panel is rendered (inactive ones are
 * `hidden`), so the content is in the HTML for search engines and for
 * anyone without JavaScript. Arrow keys move between tabs.
 */
export function UseCaseTabs({ cases }: { cases: UseCase[] }) {
  const [active, setActive] = useState(cases[0].id);
  const base = useId();

  function onKey(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + cases.length) % cases.length;
    setActive(cases[next].id);
    document.getElementById(`${base}-tab-${cases[next].id}`)?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Use cases"
        className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:w-fit sm:rounded-xl sm:bg-surface/60 sm:p-1 sm:shadow-frame [&::-webkit-scrollbar]:hidden"
      >
        {cases.map((c, i) => {
          const selected = c.id === active;
          return (
            <button
              key={c.id}
              id={`${base}-tab-${c.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${base}-panel-${c.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(c.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                "relative shrink-0 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand",
                selected ? "text-foreground" : "text-secondary hover:text-foreground"
              )}
            >
              {selected ? (
                <motion.span
                  layoutId="use-case-pill"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  className="absolute inset-0 rounded-lg bg-elevated shadow-card"
                />
              ) : null}
              <span className="relative">{c.tab}</span>
            </button>
          );
        })}
      </div>

      {cases.map((c) => (
        <div
          key={c.id}
          id={`${base}-panel-${c.id}`}
          role="tabpanel"
          aria-labelledby={`${base}-tab-${c.id}`}
          hidden={c.id !== active}
          className="mt-8"
        >
          {c.id === active ? <Panel c={c} /> : <Panel c={c} still />}
        </div>
      ))}
    </div>
  );
}

function Panel({ c, still }: { c: UseCase; still?: boolean }) {
  const enter = (i: number) =>
    still
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, ease: ease.out, delay: i * 0.06 },
        };

  return (
    <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
      <motion.div {...enter(0)} className="rounded-2xl bg-surface/60 p-6 shadow-frame sm:p-8">
        <p className="font-mono text-[11px] tracking-[0.14em] text-faint uppercase">{c.who}</p>
        <h3 className="mt-4 font-serif-display text-2xl leading-snug tracking-[-0.015em] text-balance text-foreground md:text-3xl">
          {c.problem}
        </h3>
        <ol className="mt-8 space-y-5">
          {c.steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="font-mono text-xs text-brand-text tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <p className="text-[15px] font-medium text-foreground">{s.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </motion.div>

      <motion.div {...enter(1)} className="flex flex-col rounded-2xl bg-surface/60 p-1.5 shadow-frame">
        <div className="flex flex-1 flex-col rounded-[10px] border border-border-subtle bg-base p-5">
          <p className="flex items-center gap-2 font-mono text-[11px] text-faint">
            <MessageSquareText className="size-3.5" strokeWidth={1.5} /> Ask your workspace
          </p>
          <p className="mt-4 ml-auto w-fit max-w-[90%] rounded-xl bg-surface px-3.5 py-2.5 text-sm text-foreground shadow-card">
            {c.ask}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-secondary">{c.answer}</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-6">
            {c.sources.map((s, i) => (
              <span
                key={s}
                className="inline-flex items-center gap-1.5 rounded-md bg-surface px-2 py-1 text-xs text-secondary shadow-card"
              >
                <span className="font-mono text-[10px] text-brand-text">{i + 1}</span>
                {s}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
