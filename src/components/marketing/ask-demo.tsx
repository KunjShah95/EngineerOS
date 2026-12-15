"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CalendarClock,
  CheckSquare,
  FileText,
  GitMerge,
  Inbox,
  MessageSquareText,
  Scale,
  Search,
  Sun,
} from "lucide-react";

import { Window } from "@/components/marketing/primitives";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The hero's one idea: a question goes in, an answer comes out, and every
 * claim lights up the source it came from. It plays once per question;
 * clicking another question replays it. Content is a sample workspace.
 */

type Kind = "decision" | "note" | "task" | "chat";
type Source = { kind: Kind; title: string; meta: string };
type Segment = string | number; // number = citation index (1-based)

interface Scenario {
  q: string;
  label: string;
  retrieval: string;
  pinned?: string;
  answer: Segment[];
  sources: Source[];
  flag?: string;
}

const SCENARIOS: Scenario[] = [
  {
    label: "Why no Redis?",
    q: "Why did we move sessions off Redis?",
    retrieval: "semantic · 3 of 412 notes",
    answer: [
      "In March the Redis session store was replaced with signed cookies and a Postgres sessions table.",
      1,
      " Redis held nothing but sessions, and its failover logged everyone out during two deploys.",
      2,
      " The cost, about 4 ms on cold requests, was accepted. Revisit if auth p95 passes 40 ms.",
      3,
    ],
    sources: [
      { kind: "decision", title: "Replace Redis session store", meta: "PR #214 · merged Mar 4" },
      { kind: "note", title: "Incident: mass logout on deploy", meta: "Note · Mar 11" },
      { kind: "task", title: "Alert when auth p95 > 40 ms", meta: "Task · Todo" },
    ],
  },
  {
    label: "Queue decided?",
    q: "Have we already decided on a job queue?",
    retrieval: "semantic + keyword · 3 hits",
    answer: [
      "Yes. In January the team chose a Postgres job queue drained by the client, so there is no worker to run.",
      1,
      " A task opened this week proposes adding SQS.",
      2,
      " That reverses the earlier decision, so both are flagged for review before anyone builds it.",
      3,
    ],
    sources: [
      { kind: "decision", title: "Postgres as the job queue", meta: "PR #96 · merged Jan 19" },
      { kind: "task", title: "Add SQS for email jobs", meta: "Task · Backlog" },
      { kind: "chat", title: "#infra thread on queues", meta: "Pasted chat · Jan 17" },
    ],
    flag: "Possible conflict with a decision from Jan 19",
  },
  {
    label: "As of Jan 8",
    q: "What did I believe about caching on Jan 8?",
    retrieval: "history · notes as written on 2026-01-08",
    pinned: "2026-01-08",
    answer: [
      "On Jan 8 your notes said to cache rendered pages at the edge for 60 seconds and skip a data cache entirely.",
      1,
      " The architecture note was rewritten on Feb 2, so this answer quotes the older version.",
      2,
      " One note has no snapshot from that date and is left out.",
      3,
    ],
    sources: [
      { kind: "note", title: "Caching strategy v1", meta: "Version from Jan 6" },
      { kind: "note", title: "Architecture overview", meta: "Edited since · Feb 2" },
      { kind: "note", title: "CDN vendor notes", meta: "Excluded · no snapshot" },
    ],
  },
];

const KIND_ICON = {
  decision: GitMerge,
  note: FileText,
  task: CheckSquare,
  chat: MessageSquareText,
} as const;

const NAV = [
  { icon: Inbox, label: "Inbox" },
  { icon: Sun, label: "Today" },
  { icon: FileText, label: "Notes" },
  { icon: CheckSquare, label: "Tasks" },
  { icon: Scale, label: "Decisions" },
  { icon: MessageSquareText, label: "Ask", active: true },
];

type Phase = "typing" | "searching" | "answering" | "done";

export function AskDemo() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const scenario = SCENARIOS[index];

  // Words with their citation, flattened once per scenario.
  const tokens = useMemo(() => {
    const out: { word?: string; cite?: number }[] = [];
    for (const seg of scenario.answer) {
      if (typeof seg === "number") out.push({ cite: seg });
      else for (const w of seg.trim().split(" ")) out.push({ word: w });
    }
    return out;
  }, [scenario]);

  const [shown, setShown] = useState(0);

  // Reduced motion: skip straight to the finished state.
  const effectivePhase: Phase = reduce ? "done" : phase;
  const effectiveTyped = reduce ? scenario.q.length : typed;
  const effectiveShown = reduce ? tokens.length : shown;

  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    if (phase === "typing") {
      if (typed < scenario.q.length) t = setTimeout(() => setTyped((n) => n + 1), typed === 0 ? 500 : 28);
      else t = setTimeout(() => setPhase("searching"), 250);
    } else if (phase === "searching") {
      t = setTimeout(() => setPhase("answering"), 900);
    } else if (phase === "answering") {
      if (shown < tokens.length) t = setTimeout(() => setShown((n) => n + 1), 45);
      else t = setTimeout(() => setPhase("done"), 0);
    }
    return () => clearTimeout(t);
  }, [phase, typed, shown, scenario.q.length, tokens.length, reduce]);

  const play = (i: number) => {
    setIndex(i);
    setTyped(0);
    setShown(0);
    setPhase("typing");
  };

  const cited = new Set(tokens.slice(0, effectiveShown).filter((t) => t.cite).map((t) => t.cite!));
  const answering = effectivePhase === "answering" || effectivePhase === "done";

  return (
    <Window
      title="acme-platform · Ask"
      meta={
        <span className="flex items-center gap-1.5 font-mono text-[10px] text-faint">
          <span className="size-1.5 rounded-full bg-success" />
          Sample workspace
        </span>
      }
    >
      <div className="grid min-h-[27rem] grid-cols-1 md:grid-cols-[11rem_1fr] lg:grid-cols-[11rem_1fr_18rem]">
        {/* Sidebar */}
        <nav aria-hidden className="hidden border-r border-border-subtle bg-surface/50 p-2 md:block">
          {NAV.map(({ icon: Icon, label, active }) => (
            <div
              key={label}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px]",
                active ? "bg-surface-hover text-foreground" : "text-faint"
              )}
            >
              <Icon className="size-3.5" strokeWidth={1.5} />
              {label}
            </div>
          ))}
          <p className="mt-6 px-2.5 font-mono text-[10px] tracking-wider text-faint uppercase">Projects</p>
          {["Auth", "Billing", "Infra"].map((p, i) => (
            <div key={p} className="flex items-center gap-2.5 px-2.5 py-1.5 text-[13px] text-faint">
              <span className={cn("size-2 rounded-[3px]", ["bg-info", "bg-warning", "bg-success"][i])} />
              {p}
            </div>
          ))}
        </nav>

        {/* Conversation */}
        <div className="flex min-w-0 flex-col">
          <div className="flex gap-1 overflow-x-auto border-b border-border-subtle px-3 py-2 [scrollbar-width:none]">
            {SCENARIOS.map((s, i) => (
              <button
                key={s.label}
                type="button"
                onClick={() => play(i)}
                aria-pressed={i === index}
                className={cn(
                  "relative shrink-0 rounded-md px-3 py-1.5 text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand",
                  i === index ? "text-foreground" : "text-faint hover:text-secondary"
                )}
              >
                {i === index ? (
                  <motion.span
                    layoutId="ask-tab"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    className="absolute inset-0 rounded-md bg-surface-hover shadow-frame"
                  />
                ) : null}
                <span className="relative">{s.label}</span>
              </button>
            ))}
            <span className="ml-auto hidden shrink-0 self-center pr-1 font-mono text-[10px] text-faint sm:block">
              click a question
            </span>
          </div>

          <div className="flex-1 space-y-6 p-5 sm:p-7" aria-live="polite">
            {/* Question */}
            <div className="flex justify-end">
              <p className="max-w-md rounded-xl rounded-br-sm bg-surface-hover px-4 py-2.5 text-sm text-foreground">
                {scenario.q.slice(0, effectiveTyped)}
                {effectivePhase === "typing" ? (
                  <span aria-hidden className="ml-px inline-block h-4 w-px translate-y-0.5 animate-pulse bg-foreground" />
                ) : null}
              </p>
            </div>

            {/* Retrieval line */}
            <AnimatePresence mode="wait">
              {effectivePhase !== "typing" ? (
                <motion.div
                  key={`r-${index}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: ease.out }}
                  className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-faint"
                >
                  {scenario.pinned ? (
                    <span className="inline-flex items-center gap-1.5 rounded border border-brand/30 bg-brand/10 px-1.5 py-0.5 text-brand-text">
                      <CalendarClock className="size-3" strokeWidth={1.5} />
                      as of {scenario.pinned}
                    </span>
                  ) : null}
                  <Search className="size-3" strokeWidth={1.5} />
                  {effectivePhase === "searching" ? (
                    <span className="animate-pulse">searching…</span>
                  ) : (
                    <span>{scenario.retrieval}</span>
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* Answer */}
            {answering ? (
              <p className="max-w-xl text-[15px] leading-7 text-foreground/90">
                {tokens.slice(0, effectiveShown).map((t, i) =>
                  t.cite ? (
                    <motion.sup
                      key={`${index}-${i}`}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 28 }}
                      className="mr-1 -ml-0.5 inline-flex size-4 items-center justify-center rounded bg-brand/15 align-[0.2em] font-mono text-[10px] font-medium text-brand-text"
                    >
                      {t.cite}
                    </motion.sup>
                  ) : (
                    <motion.span
                      key={`${index}-${i}`}
                      initial={{ opacity: 0, filter: "blur(6px)" }}
                      animate={{ opacity: 1, filter: "blur(0px)" }}
                      transition={{ duration: 0.3, ease: ease.out }}
                    >
                      {t.word}{" "}
                    </motion.span>
                  )
                )}
              </p>
            ) : null}

            {scenario.flag && effectivePhase === "done" ? (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: ease.out }}
                className="inline-flex items-center gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-1.5 text-xs text-warning"
              >
                <Scale className="size-3.5" strokeWidth={1.5} />
                {scenario.flag}
              </motion.p>
            ) : null}
          </div>
        </div>

        {/* Sources */}
        <aside className="border-t border-border-subtle bg-surface/40 p-3 md:col-span-2 lg:col-span-1 lg:border-t-0 lg:border-l">
          <p className="px-2 pt-1 pb-3 font-mono text-[10px] tracking-wider text-faint uppercase">
            Sources · why this answer
          </p>
          <ul className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
            {scenario.sources.map((s, i) => {
              const on = cited.has(i + 1);
              const Icon = KIND_ICON[s.kind];
              return (
                <li
                  key={`${index}-${s.title}`}
                  className={cn(
                    "rounded-lg border p-3 transition-[border-color,background-color,opacity] duration-300 ease-out",
                    on ? "border-brand/40 bg-brand/[0.07] opacity-100" : "border-border-subtle bg-base/40 opacity-50"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex size-4 items-center justify-center rounded font-mono text-[10px] transition-colors duration-300",
                        on ? "bg-brand text-brand-ink" : "bg-surface-hover text-faint"
                      )}
                    >
                      {i + 1}
                    </span>
                    <Icon className="size-3.5 text-faint" strokeWidth={1.5} />
                    <span className="font-mono text-[10px] text-faint capitalize">{s.kind}</span>
                  </div>
                  <p className="mt-2 text-[13px] leading-snug text-foreground">{s.title}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-faint">{s.meta}</p>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </Window>
  );
}
