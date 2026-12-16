"use client";

import { ArrowRight, Command, CornerDownLeft, FileText, Sparkles } from "lucide-react";

import { Frame, SectionHeading } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";
import { cn } from "@/lib/utils";

/**
 * The workspace the decisions live in. Each cell shows a slice of the real
 * UI and has exactly one hover behaviour (focus works too: every cell is
 * focusable so keyboard users get the same reveal).
 */
export function LandingFeatures() {
  return (
    <section id="workspace">
      <Frame className="px-4 py-20 sm:px-8 md:py-32">
        <Reveal>
          <SectionHeading
            eyebrow="The workspace"
            title="Notes, tasks and projects that point at each other."
            body="Decisions are only useful next to the work they explain. So the same place holds your notes, your board and your days, and everything links."
          />
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-3 md:grid-cols-6">
          <Cell className="md:col-span-4" title="Notes with [[wikilinks]]" body="Markdown with backlinks. Hover a link to see where it goes.">
            <NotesArt />
          </Cell>
          <Cell className="md:col-span-2" title="Search by meaning" body="⌘K finds the note even when you've forgotten its words.">
            <SearchArt />
          </Cell>
          <Cell className="md:col-span-2" title="Days that roll over" body="One daily note. Yesterday's unfinished tasks carry forward.">
            <DailyArt />
          </Cell>
          <Cell className="md:col-span-2" title="A board that keeps up" body="Kanban with priorities, due dates and linked notes.">
            <BoardArt />
          </Cell>
          <Cell className="md:col-span-2" title="A graph you didn't draw" body="Links between notes, tasks and projects, mapped for you.">
            <GraphArt />
          </Cell>
        </div>

        <Reveal className="mt-10 border-t border-border-subtle pt-8">
          <p className="max-w-3xl text-sm leading-7 text-secondary">
            <span className="text-foreground">Also in the box:</span> GitHub issue import that stays in sync, PDF chat with
            citations, voice notes with transcription, mind maps from any note, recurring tasks and auto-triage rules,
            calendar export, separate workspaces for work and clients, and team invites guarded by row-level security.
          </p>
        </Reveal>
      </Frame>
    </section>
  );
}

function Cell({
  title,
  body,
  className,
  children,
}: {
  title: string;
  body: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Reveal className={className}>
      <div
        tabIndex={0}
        className="group/cell flex h-full flex-col rounded-2xl bg-surface/60 p-1.5 shadow-frame outline-none transition-colors duration-200 hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        <div className="@container relative h-56 overflow-hidden rounded-lg border border-border-subtle bg-base">{children}</div>
        <div className="px-3.5 pt-4 pb-3">
          <h3 className="text-[15px] font-medium text-foreground">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-secondary">{body}</p>
        </div>
      </div>
    </Reveal>
  );
}

/* ---- Art ---- */

export function NotesArt() {
  return (
    <div className="grid h-full grid-cols-[1fr_12rem] max-sm:grid-cols-1">
      <div className="p-5 font-mono text-[12px] leading-6 text-secondary">
        <p className="text-foreground"># Auth architecture</p>
        <p className="mt-2">
          Sessions live in Postgres since{" "}
          <span className="relative inline-block">
            <span className="rounded bg-brand/10 px-0.5 text-brand-text underline decoration-brand/40 underline-offset-2">
              [[PR #214]]
            </span>
            {/* Preview: appears on hover/focus, absolutely positioned so nothing reflows. */}
            <span className="pointer-events-none absolute top-6 left-0 z-10 w-56 origin-top-left scale-95 rounded-lg border border-border-default bg-elevated p-3 font-sans text-xs leading-snug opacity-0 shadow-lift transition-[opacity,transform] duration-150 ease-out group-hover/cell:scale-100 group-hover/cell:opacity-100 group-focus-visible/cell:scale-100 group-focus-visible/cell:opacity-100">
              <span className="block font-medium text-foreground">Replace Redis session store</span>
              <span className="mt-1 block text-secondary">Decision · signed cookies + Postgres. Revisit at p95 40 ms.</span>
            </span>
          </span>
          .
        </p>
        <p>Middleware refreshes the cookie on every server render.</p>
        <p className="mt-2">- [x] Rotate signing key</p>
        <p>- [ ] Load test cold path</p>
      </div>
      <div className="border-l border-border-subtle bg-surface/40 p-4 max-sm:hidden">
        <p className="font-mono text-[10px] tracking-wider text-faint uppercase">Backlinks · 3</p>
        {["Incident: mass logout", "Sprint 14 plan", "Onboarding checklist"].map((t) => (
          <p key={t} className="mt-3 flex items-center gap-2 text-xs text-secondary">
            <FileText className="size-3 shrink-0 text-faint" strokeWidth={1.5} />
            {t}
          </p>
        ))}
      </div>
    </div>
  );
}

export function SearchArt() {
  const keyword = ["No results for “why are users logged out”"];
  const semantic = ["Incident: mass logout on deploy", "Replace Redis session store", "Auth architecture"];
  return (
    <div className="flex h-full items-center justify-center p-4">
      <div className="w-full rounded-lg border border-border-default bg-elevated shadow-frame">
        <div className="flex items-center gap-2 border-b border-border-subtle px-3 py-2.5 text-xs text-foreground">
          <Command className="size-3.5 text-faint" strokeWidth={1.5} />
          why are users logged out
        </div>
        <div className="flex items-center gap-1 px-3 pt-2 font-mono text-[10px]">
          <span className="rounded px-1.5 py-0.5 text-faint transition-colors group-hover/cell:text-faint">keyword</span>
          <span className="rounded px-1.5 py-0.5 text-faint transition-colors duration-200 group-hover/cell:bg-brand/15 group-hover/cell:text-brand-text group-focus-visible/cell:bg-brand/15 group-focus-visible/cell:text-brand-text">
            <Sparkles className="mr-1 inline size-2.5" strokeWidth={1.5} />
            meaning
          </span>
        </div>
        <div className="relative h-24">
          <ul className="absolute inset-0 p-2 transition-opacity duration-200 group-hover/cell:opacity-0 group-focus-visible/cell:opacity-0">
            {keyword.map((r) => (
              <li key={r} className="px-2 py-1.5 text-xs text-faint">{r}</li>
            ))}
          </ul>
          <ul className="absolute inset-0 p-2 opacity-0 transition-opacity duration-300 group-hover/cell:opacity-100 group-focus-visible/cell:opacity-100">
            {semantic.map((r, i) => (
              <li key={r} className={cn("flex items-center justify-between rounded px-2 py-1 text-xs text-secondary", i === 0 && "bg-surface-hover text-foreground")}>
                {r}
                {i === 0 ? <CornerDownLeft className="size-3 text-faint" strokeWidth={1.5} /> : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function DailyArt() {
  return (
    <div className="grid h-full grid-cols-2 gap-px bg-border-subtle">
      {["Yesterday", "Today"].map((d, col) => (
        <div key={d} className="relative bg-base p-3">
          <p className="font-mono text-[10px] tracking-wider text-faint uppercase">{d}</p>
          <ul className="mt-3 space-y-2 text-[11px]">
            {col === 0 ? (
              <>
                <li className="text-faint line-through">Rotate signing key</li>
                <li className="text-faint line-through">Review PR #214</li>
              </>
            ) : (
              <>
                <li className="text-secondary">Write migration notes</li>
                <li className="text-secondary">Standup 10:00</li>
              </>
            )}
          </ul>
        </div>
      ))}
      {/* The rolled-over task travels from yesterday into today on hover. */}
      <div className="pointer-events-none absolute top-[6.4rem] left-3 rounded border border-brand/30 bg-brand/[0.08] px-2 py-1 text-[11px] text-foreground transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cell:translate-x-[calc(50cqw)] group-focus-visible/cell:translate-x-[calc(50cqw)]">
        Load test cold path <ArrowRight className="ml-0.5 inline size-3 text-brand-text" strokeWidth={1.5} />
      </div>
    </div>
  );
}

export function BoardArt() {
  const cols = ["Todo", "Doing", "Done"];
  return (
    <div className="grid h-full grid-cols-3 gap-2 p-3">
      {cols.map((c, i) => (
        <div key={c} className="rounded-md bg-surface/60 p-2">
          <p className="font-mono text-[10px] text-faint">{c}</p>
          <div className="mt-2 space-y-1.5">
            {i === 0 ? <Card label="Alert on p95" dot="bg-warning" /> : null}
            {i === 1 ? (
              <div className="transition-opacity duration-200 group-hover/cell:opacity-0 group-focus-visible/cell:opacity-0">
                <Card label="Session table" dot="bg-danger" />
              </div>
            ) : null}
            {i === 2 ? (
              <>
                <Card label="Rotate key" dot="bg-info" done />
                <Card label="Cookie flags" dot="bg-info" done />
              </>
            ) : null}
          </div>
        </div>
      ))}
      {/* The "Doing" card is picked up and dropped into Done. */}
      <div className="pointer-events-none absolute top-[2.85rem] left-[calc(33.33%+0.25rem)] w-[calc(33.33%-1.25rem)] opacity-0 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cell:translate-x-[calc(100%+1.25rem)] group-hover/cell:translate-y-[4.6rem] group-hover/cell:rotate-0 group-hover/cell:opacity-100 group-focus-visible/cell:translate-x-[calc(100%+1.25rem)] group-focus-visible/cell:translate-y-[4.6rem] group-focus-visible/cell:opacity-100">
        <Card label="Session table" dot="bg-danger" lifted />
      </div>
    </div>
  );
}

function Card({ label, dot, done, lifted }: { label: string; dot: string; done?: boolean; lifted?: boolean }) {
  return (
    <div
      className={cn(
        "rounded border border-border-subtle bg-elevated px-2 py-1.5 text-[10px]",
        done ? "text-faint" : "text-foreground",
        lifted && "border-brand/40 shadow-lift"
      )}
    >
      <span className={cn("mr-1.5 inline-block size-1.5 rounded-full", dot)} />
      {label}
    </div>
  );
}

const NODES = [
  { x: 50, y: 50, r: 7, hub: true },
  { x: 20, y: 28, r: 4 },
  { x: 80, y: 24, r: 4 },
  { x: 84, y: 66, r: 5 },
  { x: 22, y: 74, r: 4 },
  { x: 50, y: 14, r: 3 },
  { x: 62, y: 84, r: 3 },
  { x: 8, y: 50, r: 3 },
  { x: 94, y: 44, r: 3 },
];
const EDGES = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 5], [3, 6], [4, 7], [2, 8], [3, 8], [4, 6]];

export function GraphArt() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" className="h-full w-full p-4" aria-hidden>
      {EDGES.map(([a, b]) => {
        const hub = a === 0;
        return (
          <line
            key={`${a}-${b}`}
            x1={NODES[a].x}
            y1={NODES[a].y}
            x2={NODES[b].x}
            y2={NODES[b].y}
            strokeWidth={0.4}
            className={cn(
              "stroke-[var(--border-default)] transition-[stroke] duration-300",
              hub && "group-hover/cell:stroke-[var(--brand)] group-focus-visible/cell:stroke-[var(--brand)]"
            )}
          />
        );
      })}
      {NODES.map((n, i) => (
        <circle
          key={i}
          cx={n.x}
          cy={n.y}
          r={n.r}
          className={cn(
            "transition-[fill] duration-300",
            n.hub
              ? "fill-[var(--brand)]"
              : i <= 4
                ? "fill-[var(--border-default)] group-hover/cell:fill-[var(--brand-text)] group-focus-visible/cell:fill-[var(--brand-text)]"
                : "fill-[var(--border-default)]"
          )}
        />
      ))}
    </svg>
  );
}
