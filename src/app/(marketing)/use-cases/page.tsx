import { LandingCta } from "@/components/marketing/landing-cta";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { PageHero, PageSection } from "@/components/marketing/page-kit";
import { Reveal } from "@/components/marketing/reveal";
import { UseCaseTabs, type UseCase } from "@/components/marketing/use-case-tabs";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Use cases: onboarding, incidents, reviews, solo work",
  description:
    "How engineering teams and solo builders use EngineerOS: onboard new engineers faster, keep incident follow-ups, run architecture reviews with history, and remember your own reasoning.",
  path: "/use-cases",
});

const CASES: UseCase[] = [
  {
    id: "onboarding",
    tab: "Onboarding",
    who: "For teams hiring engineers",
    problem: "New engineers ask “why is it like this?” and the person who knew left last spring.",
    steps: [
      { title: "Point it at the repo", body: "Link your main repositories. Every merged PR from then on becomes a note with its reasoning." },
      { title: "Decisions pile up on their own", body: "The notes turn into decision records: what was chosen, what was rejected, and why." },
      { title: "New people ask the workspace", body: "Instead of interrupting a senior engineer, they ask and get an answer with links to the source." },
    ],
    ask: "Why do we use Postgres for the job queue instead of SQS?",
    answer:
      "The team chose a client-drained Postgres queue to avoid running a separate worker. SQS was considered and rejected because there was no appetite for another vendor. The record says to revisit if jobs need to run while nobody has the app open.",
    sources: ["Postgres as the job queue", "Caching strategy v2"],
  },
  {
    id: "incidents",
    tab: "Incident follow-ups",
    who: "For on-call and platform teams",
    problem: "The postmortem said “never again”. Six months later someone proposes the same change.",
    steps: [
      { title: "Write the incident up once", body: "Capture the postmortem as a note, or paste the Slack thread where it was decided." },
      { title: "The fix becomes a decision", body: "The follow-up is recorded with its context, so it outlives the incident channel." },
      { title: "It speaks up next time", body: "When someone types a task that would undo it, the decision appears under the title." },
    ],
    ask: "Has putting sessions back in Redis come up before?",
    answer:
      "Yes. Sessions moved to Postgres in PR #214 after a Redis failover logged everyone out twice. The decision says to revisit only if auth p95 goes above 40 ms.",
    sources: ["Incident: mass logout on deploy", "Replace Redis session store"],
  },
  {
    id: "reviews",
    tab: "Architecture reviews",
    who: "For tech leads and staff engineers",
    problem: "Every design review restarts from zero because last quarter's reasoning lives in someone's head.",
    steps: [
      { title: "Bring the history to the review", body: "Search past decisions on the topic before the meeting, with their trade-offs." },
      { title: "Record the outcome", body: "Paste the meeting notes or chat; the decision is extracted and filed." },
      { title: "See conflicts early", body: "If the new decision reverses an old one, the old record is flagged for review." },
    ],
    ask: "What did we decide about caching rendered pages?",
    answer:
      "Rendered pages are cached at the edge for 60 seconds, with no data cache. A data cache was rejected to keep invalidation simple. Revisit if p95 render time climbs again.",
    sources: ["Caching strategy v2"],
  },
  {
    id: "solo",
    tab: "Solo builders",
    who: "For indie hackers and freelancers",
    problem: "You made a dozen calls last month and can't remember why you made half of them.",
    steps: [
      { title: "Keep one workspace per client", body: "Notes, tasks and decisions stay separate for each project or client." },
      { title: "Capture as you go", body: "Paste the AI chat where you worked something out. It's saved and searchable." },
      { title: "Ask Claude, with your context", body: "Connect Claude and it reads your own decisions before it answers." },
    ],
    ask: "Why did I pick Stripe over Paddle for this client?",
    answer:
      "You chose Stripe because the client already had an account and needed usage-based billing. Paddle was rejected because its merchant-of-record fee didn't fit their margins.",
    sources: ["Billing provider choice", "Client kickoff notes"],
  },
];

export default function UseCasesPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="Use cases"
        title={
          <>
            Built for the question <em className="font-light text-brand-text italic">nobody can answer.</em>
          </>
        }
        lede="Every engineering team has decisions nobody remembers making. Here's how people use EngineerOS to keep the reasoning findable, whether there are fifty of you or one."
        secondary={{ href: "/product", label: "Take the product tour" }}
      />

      <PageSection>
        <Reveal>
          <UseCaseTabs cases={CASES} />
        </Reveal>
        <p className="mt-8 text-xs text-faint">
          Examples use a sample workspace. Your answers come from your own notes and decisions.
        </p>
      </PageSection>

      <LandingCta secondary={{ href: "/pricing", label: "See pricing" }} />
    </MarketingShell>
  );
}
