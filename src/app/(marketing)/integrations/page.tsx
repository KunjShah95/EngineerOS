import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { LandingCta } from "@/components/marketing/landing-cta";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { PageHero, PageSection } from "@/components/marketing/page-kit";
import { Reveal } from "@/components/marketing/reveal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Integrations: GitHub, Claude, MCP and your own AI keys",
  description:
    "EngineerOS works with GitHub (issues, merged PRs, sign-in), Claude and other MCP clients, nine AI providers on your own key, voice transcription, and calendar export.",
  path: "/integrations",
});

type Integration = { name: string; mark: string; tag: string; body: string; href?: string };

const GROUPS: { title: string; body: string; items: Integration[] }[] = [
  {
    title: "Where the code is",
    body: "The reasoning lives in pull requests and issues. EngineerOS reads it from there.",
    items: [
      {
        name: "GitHub pull requests",
        mark: "PR",
        tag: "Built in",
        body: "Merged PRs become decision notes with their description and the tasks they closed. The webhook is registered for you when you link a repo.",
      },
      {
        name: "GitHub issues",
        mark: "IS",
        tag: "Built in",
        body: "Import issues as tasks. Edits, closes, reopens and deletes flow back within seconds.",
      },
      {
        name: "GitHub sign-in",
        mark: "GH",
        tag: "Built in",
        body: "Log in with your GitHub account instead of a password.",
      },
    ],
  },
  {
    title: "Where you ask questions",
    body: "Use your workspace from the AI tools you already have open.",
    items: [
      {
        name: "Claude",
        mark: "C",
        tag: "Connector",
        body: "Add EngineerOS as a custom connector on claude.ai, desktop or mobile. Claude searches your decisions and can file notes and tasks.",
        href: "/connect",
      },
      {
        name: "Claude Code",
        mark: ">_",
        tag: "MCP",
        body: "One command adds the same connector to your terminal, so coding sessions can check past decisions.",
        href: "/connect",
      },
      {
        name: "Other MCP clients",
        mark: "MC",
        tag: "MCP",
        body: "Cursor and any client that supports remote MCP servers with OAuth can connect the same way.",
        href: "/connect",
      },
    ],
  },
  {
    title: "Your own AI provider",
    body: "Bring a key from any of these and the assistant's monthly allowance no longer applies. Usage bills to your provider account.",
    items: [
      { name: "Anthropic", mark: "A", tag: "Your key", body: "Claude models for answers and decision extraction." },
      { name: "OpenAI", mark: "O", tag: "Your key", body: "GPT models and embeddings for semantic search." },
      { name: "Google Gemini", mark: "G", tag: "Your key", body: "Gemini models." },
      { name: "Mistral", mark: "M", tag: "Your key", body: "Mistral models." },
      { name: "Groq", mark: "GQ", tag: "Your key", body: "Fast inference on open models." },
      { name: "Cohere", mark: "CO", tag: "Your key", body: "Command models." },
      { name: "OpenRouter", mark: "OR", tag: "Your key", body: "One key for many model providers." },
      { name: "Hugging Face", mark: "HF", tag: "Your key", body: "Hosted open models." },
      { name: "NVIDIA NIM", mark: "NV", tag: "Your key", body: "NVIDIA-hosted model endpoints." },
    ],
  },
  {
    title: "Voice, calendar and data",
    body: "The smaller pieces that keep the workspace connected to the rest of your day.",
    items: [
      { name: "Whisper", mark: "W", tag: "Your key", body: "Transcribes voice notes. Without a key, a local fallback is used." },
      { name: "ElevenLabs and OpenAI TTS", mark: "TT", tag: "Your key", body: "Spoken replies for the voice agent." },
      { name: "Calendar (.ics)", mark: "IC", tag: "Built in", body: "Export tasks with due dates to any calendar app." },
      { name: "Markdown export", mark: "MD", tag: "Built in", body: "Download your notes as Markdown from Settings, any time." },
      { name: "Supabase", mark: "SB", tag: "Self-host", body: "Self-hosting? Your data lives in your own Supabase project." },
    ],
  },
];

export default function IntegrationsPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="Integrations"
        title={
          <>
            Plugs into the places <em className="font-light text-brand-text italic">decisions happen.</em>
          </>
        }
        lede="GitHub for the record, Claude for the questions, and your own AI key if you'd rather pay your provider directly. Only integrations that exist today are listed here."
        secondary={{ href: "/connect", label: "Connect Claude" }}
      />

      {GROUPS.map((g) => (
        <PageSection key={g.title} title={g.title} body={g.body}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((it, i) => (
              <li key={it.name}>
                <Reveal delay={(i % 3) * 0.05} className="h-full">
                  <Card it={it} />
                </Reveal>
              </li>
            ))}
          </ul>
        </PageSection>
      ))}

      <LandingCta secondary={{ href: "/security", label: "Read about security" }} />
    </MarketingShell>
  );
}

function Card({ it }: { it: Integration }) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-elevated font-mono text-xs font-semibold text-foreground shadow-card">
          {it.mark}
        </span>
        <span className="rounded-full bg-base px-2 py-0.5 font-mono text-[10px] tracking-wide text-faint uppercase shadow-card">
          {it.tag}
        </span>
      </div>
      <h3 className="mt-5 flex items-center gap-1.5 text-[15px] font-medium text-foreground">
        {it.name}
        {it.href ? (
          <ArrowUpRight
            className="size-3.5 text-faint transition-transform duration-200 group-hover/int:translate-x-0.5 group-hover/int:-translate-y-0.5 group-hover/int:text-foreground"
            strokeWidth={1.5}
          />
        ) : null}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-secondary">{it.body}</p>
    </>
  );
  const cls = "group/int block h-full rounded-2xl bg-surface/60 p-5 shadow-frame transition-colors duration-200";
  return it.href ? (
    <Link
      href={it.href}
      className={`${cls} hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`}
    >
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
