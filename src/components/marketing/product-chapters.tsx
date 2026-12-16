"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check } from "lucide-react";

import { CaptureVisual, DistilVisual, RecallVisual } from "@/components/marketing/landing-how";
import { BoardArt, NotesArt } from "@/components/marketing/landing-features";
import { cn } from "@/lib/utils";

const CHAPTERS = [
  {
    id: "capture",
    label: "Capture",
    title: "The why gets written down without anyone filing it.",
    body: "Link a repo and every merged pull request becomes a searchable note: the description, the discussion, and the tasks it closed. Paste a ChatGPT, Claude or Slack thread and it's saved the same way.",
    points: ["Merged PRs become notes automatically", "Paste any chat from /decisions", "GitHub issues import and stay in sync"],
    Visual: CaptureVisual,
  },
  {
    id: "decide",
    label: "Decide",
    title: "Notes become decision records you can find again.",
    body: "AI pulls out the decision, the context that forced it, the alternatives you rejected, the trade-offs, and when to revisit it. When a new decision reverses an old one, the old one is flagged for review.",
    points: ["Decision, context, rejected options, trade-offs", "Stale-decision alerts on conflicts", "No AI key, no invented record"],
    Visual: DistilVisual,
  },
  {
    id: "recall",
    label: "Recall",
    title: "Past decisions show up before you make a new one.",
    body: "Start typing a task and related decisions appear under the title. Ask the assistant a question and it answers from your notes, with citations you can click and check.",
    points: ["“Decided before” hints while you type", "Cited answers, with a retrieval inspector", "Search by meaning or by keyword"],
    Visual: RecallVisual,
  },
  {
    id: "work",
    label: "Work",
    title: "The decisions sit next to the work they explain.",
    body: "Notes with [[wikilinks]] and backlinks, a kanban board with priorities and due dates, projects, and a daily note that carries yesterday's unfinished tasks forward.",
    points: ["Markdown notes with backlinks", "Board, calendar and daily notes", "Separate workspaces for work and clients"],
    Visual: WorkVisual,
  },
] as const;

/**
 * Four chapters with a sticky index. The index follows the chapter in the
 * middle of the viewport; clicking it scrolls there.
 */
export function ProductChapters() {
  const [active, setActive] = useState<string>(CHAPTERS[0].id);

  useEffect(() => {
    const els = CHAPTERS.map((c) => document.getElementById(c.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-[11rem_1fr] lg:gap-16">
      <nav aria-label="Chapters" className="hidden lg:block">
        <ol className="sticky top-28 space-y-1">
          {CHAPTERS.map((c, i) => (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand",
                  active === c.id ? "text-foreground" : "text-faint hover:text-secondary"
                )}
              >
                {active === c.id ? (
                  <motion.span
                    layoutId="chapter-active"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    className="absolute inset-0 rounded-lg bg-surface shadow-card"
                  />
                ) : null}
                <span className="relative font-mono text-[11px] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="relative">{c.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="space-y-24 md:space-y-32">
        {CHAPTERS.map((c, i) => (
          <article key={c.id} id={c.id} className="grid scroll-mt-28 items-center gap-8 md:grid-cols-2 md:gap-12">
            <div className={cn("min-w-0", i % 2 === 1 && "md:order-2")}>
              <p className="font-mono text-[11px] tracking-[0.14em] text-brand-text uppercase">
                {String(i + 1).padStart(2, "0")} · {c.label}
              </p>
              <h2 className="mt-4 font-serif-display text-3xl leading-[1.1] tracking-[-0.02em] text-balance text-foreground md:text-4xl">
                {c.title}
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-secondary">{c.body}</p>
              <ul className="mt-6 space-y-2.5">
                {c.points.map((p) => (
                  <li key={p} className="flex gap-3 text-sm text-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand-text" strokeWidth={1.5} />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0">
              <c.Visual />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function WorkVisual() {
  return (
    <div className="grid gap-3">
      <div className="rounded-2xl bg-surface p-1.5 shadow-frame">
        <div className="relative h-48 overflow-hidden rounded-lg border border-border-subtle bg-base">
          <NotesArt />
        </div>
      </div>
      <div className="rounded-2xl bg-surface p-1.5 shadow-frame">
        <div className="relative h-48 overflow-hidden rounded-lg border border-border-subtle bg-base">
          <BoardArt />
        </div>
      </div>
    </div>
  );
}
