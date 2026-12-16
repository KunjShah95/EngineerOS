import { LandingCta } from "@/components/marketing/landing-cta";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { PageHero, PageSection, Panel } from "@/components/marketing/page-kit";
import { Reveal } from "@/components/marketing/reveal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "About: why EngineerOS exists",
  description:
    "EngineerOS is built by Kunj Shah, an AI engineer in Ahmedabad, after losing too many decisions across Notion, Obsidian, GitHub issues and chat threads. Open source.",
  path: "/about",
});

const PRINCIPLES = [
  {
    title: "Data before AI",
    body: "The notes, board and daily journal came first, built to produce clean, connected data. An assistant is only as good as what it has to read.",
  },
  {
    title: "Cite or stay quiet",
    body: "Answers link to the notes they came from. Without an AI key, decision records aren't generated rather than made up.",
  },
  {
    title: "Enforced, not implied",
    body: "Plans, permissions and workspace boundaries are checked by the server and the database, not hidden behind buttons.",
  },
  {
    title: "Open by default",
    body: "The code is public. You can read how it works, run it yourself, or tell us where it's wrong.",
  },
];

export default function AboutPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="About"
        title={
          <>
            Built because everything was somewhere <em className="font-light text-brand-text italic">and nothing remembered.</em>
          </>
        }
        lede="EngineerOS is a small, independent product, built in the open by one engineer and used every day by the person who built it."
        primary={null}
        secondary={{ href: "https://github.com/KunjShah95/EngineerOS", label: "Read the code" }}
      />

      <PageSection>
        <div className="grid gap-12 lg:grid-cols-[1fr_20rem] lg:gap-16">
          <Reveal className="max-w-2xl space-y-6 text-[17px] leading-[1.75] text-secondary">
            <p>
              <span className="text-foreground">I&rsquo;m an engineer who works on several things at once.</span> I had
              architecture decisions from six months ago that I needed today, and I couldn&rsquo;t remember whether
              they were in Notion, an Obsidian vault, a Google Doc, a GitHub issue, a Slack message, or a ChatGPT
              thread buried under forty others.
            </p>
            <p>
              Tasks belonged to projects that related to notes that referenced PDFs I&rsquo;d read once. My daily
              journal never connected to the work it was about. I was the glue between six tools, and I was failing
              at it.
            </p>
            <p>
              So I built one place where notes, tasks, projects and days point at each other, and then taught it to
              keep the one thing every team loses: <span className="text-foreground">why a decision was made.</span>{" "}
              Merged pull requests and pasted chats become decision records. The next time the question comes up, the
              answer is already there, with a link to where it came from.
            </p>
            <p>
              It&rsquo;s open source because I would have loved something like this when I was starting out. If it
              helps you stop re-deciding things you&rsquo;ve already decided, that&rsquo;s the point.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <Panel className="lg:sticky lg:top-28">
              <div className="flex items-center gap-4">
                <span
                  aria-hidden
                  className="flex size-12 items-center justify-center rounded-full bg-brand font-mono text-sm font-semibold text-brand-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]"
                >
                  KS
                </span>
                <div>
                  <p className="font-medium text-foreground">Kunj Shah</p>
                  <p className="text-sm text-secondary">AI engineer, Ahmedabad</p>
                </div>
              </div>
              <ul className="mt-6 space-y-2 border-t border-border-subtle pt-5 text-sm">
                {[
                  { href: "https://kunjshah.in", label: "kunjshah.in" },
                  { href: "https://github.com/KunjShah95", label: "GitHub" },
                  { href: "https://kunjshah.in/proof-of-work", label: "Shipped work" },
                ].map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      className="text-foreground underline decoration-border-default underline-offset-4 transition-colors hover:decoration-brand focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
          </Reveal>
        </div>
      </PageSection>

      <PageSection eyebrow="How it's built" title="Four rules the product follows.">
        <ul className="grid gap-3 sm:grid-cols-2">
          {PRINCIPLES.map((p, i) => (
            <li key={p.title}>
              <Reveal delay={(i % 2) * 0.05} className="h-full">
                <Panel className="h-full">
                  <span className="font-mono text-xs text-brand-text">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 font-serif-display text-2xl tracking-[-0.015em] text-foreground">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-secondary">{p.body}</p>
                </Panel>
              </Reveal>
            </li>
          ))}
        </ul>
      </PageSection>

      <LandingCta />
    </MarketingShell>
  );
}
