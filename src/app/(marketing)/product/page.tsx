import {
  CalendarDays,
  FileSearch,
  FolderKanban,
  GitBranch,
  Mic,
  Network,
  Repeat,
  Users,
  Workflow,
} from "lucide-react";

import { LandingCta } from "@/components/marketing/landing-cta";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { PageHero, PageSection } from "@/components/marketing/page-kit";
import { ProductChapters } from "@/components/marketing/product-chapters";
import { Reveal } from "@/components/marketing/reveal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Product tour: decision records and cited answers",
  description:
    "How EngineerOS captures merged PRs and chats, turns them into decision records, and brings past decisions back with citations when you need them.",
  path: "/product",
});

const EXTRAS = [
  { icon: GitBranch, title: "GitHub sync", body: "Issues import as tasks and stay in sync through a webhook." },
  { icon: FileSearch, title: "PDF chat", body: "Upload a paper or spec and ask it questions, with citations." },
  { icon: Mic, title: "Voice notes", body: "Record a thought; it's transcribed into a note." },
  { icon: Network, title: "Graph and mind maps", body: "See how notes, tasks and projects connect." },
  { icon: Workflow, title: "Automations", body: "Recurring tasks and keyword rules for quick captures." },
  { icon: Repeat, title: "Daily rollover", body: "Unfinished tasks carry into today's note." },
  { icon: CalendarDays, title: "Calendar", body: "Events, timed tasks, reminders, and .ics export." },
  { icon: FolderKanban, title: "Workspaces", body: "Keep work, personal and client contexts apart." },
  { icon: Users, title: "Teams", body: "Invite people; row-level security decides what they see." },
];

export default function ProductPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="Product tour"
        title={
          <>
            One place that remembers <em className="font-light text-brand-text italic">why.</em>
          </>
        }
        lede="EngineerOS records the reasoning behind your engineering work as it happens, keeps it next to your notes and tasks, and brings it back the next time the same question comes up."
        secondary={{ href: "/use-cases", label: "See use cases" }}
      />

      <PageSection>
        <ProductChapters />
      </PageSection>

      <PageSection
        eyebrow="Also in the box"
        title="The rest of the workspace."
        body="Everything a decision needs around it, so you don't keep a second tool open for the work itself."
      >
        <ul className="grid gap-px overflow-hidden rounded-2xl bg-border-subtle/70 shadow-frame sm:grid-cols-2 lg:grid-cols-3">
          {EXTRAS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="bg-base">
              <Reveal delay={(i % 3) * 0.05} className="h-full p-6">
                <Icon className="size-5 text-faint" strokeWidth={1.5} />
                <h3 className="mt-4 text-[15px] font-medium text-foreground">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{body}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </PageSection>

      <LandingCta secondary={{ href: "/connect", label: "Connect Claude" }} />
    </MarketingShell>
  );
}
