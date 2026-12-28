import { LandingCta } from "@/components/marketing/landing-cta";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { PageHero, PageSection } from "@/components/marketing/page-kit";
import { Reveal } from "@/components/marketing/reveal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Changelog: what shipped in EngineerOS",
  description:
    "Every notable EngineerOS release, newest first: the Claude connector, decision records from merged PRs, measurable retrieval, calendar events and more.",
  path: "/changelog",
});

type Release = { date: string; title: string; tag?: string; items: string[] };

// Taken from the repository history. Newest first.
const RELEASES: Release[] = [
  {
    date: "2026-12-25",
    title: "Life OS, and free for everyone",
    tag: "New",
    items: [
      "Today, Inbox, life areas, a daily check-in and a weekly review: one place for your work and the rest of your life.",
      "EngineerOS is free. Plans and limits are gone: unlimited workspaces, collaborators and assistant messages.",
    ],
  },
  {
    date: "2026-12-16",
    title: "A site about the product",
    items: [
      "New pages: product tour, use cases, integrations, security, changelog and about.",
      "The lessons and knowledge map are retired so the site can focus on the workspace.",
    ],
  },
  {
    date: "2026-12-15",
    title: "Claude connector",
    tag: "New",
    items: [
      "Add EngineerOS to Claude as a custom connector and sign in with OAuth 2.1.",
      "Ten tools: search notes, tasks and decisions, read them in full, capture notes, and create or update tasks. No delete tools.",
      "A consent screen that shows where you're returning to, and Settings → Integrations to disconnect.",
    ],
  },
  {
    date: "2026-12-15",
    title: "New look, inside and out",
    items: [
      "A redesigned site built around engineering memory, with an interactive Q&A demo.",
      "The app picks up the same design: one ember accent, quieter surfaces, a sidebar that follows you.",
      "Login and sign-up show what the product does while you sign in.",
      "Every app page now works on a phone screen.",
    ],
  },
  {
    date: "2026-10-02",
    title: "The first ten minutes",
    items: [
      "One-click sample workspace, so there's something to search on day one.",
      "Retrieval inspector: see which passages an answer came from and how confident the match was.",
      "Time-travel Q&A: ask what you knew as of a date.",
      "Focus is trapped in dialogs and panels, and the calendar announces its context to screen readers.",
    ],
  },
  {
    date: "2026-09-28",
    title: "The decision suite",
    tag: "Big one",
    items: [
      "Merged pull requests are captured as decision notes automatically.",
      "Decision records: the decision, its context, rejected alternatives, trade-offs, and when to revisit.",
      "Paste a chat from ChatGPT, Claude or Slack and its decision is extracted.",
      "Related past decisions appear while you type a new task.",
      "Stale-decision alerts when a new decision reverses an old one.",
      "GitHub webhooks register themselves when you link a repo, and issue changes sync back into tasks.",
      "Sign in with GitHub.",
    ],
  },
  {
    date: "2026-09-14",
    title: "Plans and teams",
    items: [
      "Free, Pro and Team plans, enforced on the server rather than hidden in the UI.",
      "Bring your own AI key on any plan and the assistant allowance goes away.",
    ],
  },
  {
    date: "2026-09-01",
    title: "Retrieval you can measure",
    items: [
      "An evaluation harness for the assistant's search, so ranking changes are checked rather than guessed.",
      "Hybrid ranking that fuses keyword and semantic results, with provenance on every citation.",
      "The blog, starting with how retrieval works.",
    ],
  },
  {
    date: "2026-08-11",
    title: "Calendar events",
    items: [
      "Day and week views on an hour grid: click or drag to create, drag to move, drag the edge to resize.",
      "Recurring events and reminders that land in your notifications.",
      "Timed tasks with start and end times, on the calendar and the board.",
    ],
  },
];

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function ChangelogPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="Changelog"
        title="What shipped."
        lede="Notable releases, newest first. The full history is in the GitHub repository, commit by commit."
        primary={null}
        secondary={{ href: "https://github.com/KunjShah95/EngineerOS/commits", label: "Browse commits" }}
      />

      <PageSection>
        <ol className="relative">
          {RELEASES.map((r, i) => (
            <li key={`${r.date}-${r.title}`} className="grid gap-4 pb-14 last:pb-0 md:grid-cols-[12rem_1fr] md:gap-10">
              <div className="md:pt-1">
                <time dateTime={r.date} className="font-mono text-xs tracking-wide text-faint md:sticky md:top-28">
                  {formatDate(r.date)}
                </time>
              </div>
              <Reveal delay={Math.min(i, 2) * 0.04} className="relative md:border-l md:border-border-subtle md:pl-10">
                <span
                  aria-hidden
                  className="absolute top-2 -left-[5px] hidden size-[9px] rounded-full border-2 border-base bg-brand md:block"
                />
                <h2 className="flex flex-wrap items-center gap-3 font-serif-display text-2xl tracking-[-0.015em] text-foreground md:text-3xl">
                  {r.title}
                  {r.tag ? (
                    <span className="rounded-full bg-brand/15 px-2 py-0.5 font-sans text-[11px] font-medium tracking-normal text-brand-text">
                      {r.tag}
                    </span>
                  ) : null}
                </h2>
                <ul className="mt-5 space-y-2.5">
                  {r.items.map((it) => (
                    <li key={it} className="flex gap-3 text-[15px] leading-relaxed text-secondary">
                      <span aria-hidden className="mt-[0.7em] size-1 shrink-0 rounded-full bg-border-default" />
                      {it}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </li>
          ))}
        </ol>
      </PageSection>

      <LandingCta />
    </MarketingShell>
  );
}
