import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { CopyBlock } from "@/components/learn/CopyBlock";
import { Frame, SectionHeading, TextLink } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";
import { ALL_TOPICS, SITE_URL, TRACKS } from "@/content/learn";
import { listToolSummaries } from "@/lib/mcp/server";

const SNIPPET = `{
  "mcpServers": {
    "engineeros": { "url": "${SITE_URL}/api/mcp" }
  }
}`;

/**
 * The free layer: lessons, the prerequisite map and a public MCP server.
 * It earns trust before anyone signs up, so it sits after the product story,
 * not instead of it.
 */
export function LandingOpen() {
  const tools = listToolSummaries().length;
  return (
    <section id="learn">
      <Frame className="px-4 py-20 sm:px-8 md:py-32">
        <Reveal>
          <SectionHeading
            eyebrow="Free, no account"
            title="Learn the system design behind the decisions."
            body={`${ALL_TOPICS.length} short, trade-off-first lessons across ${TRACKS.length} tracks, wired into a map of what to learn before what. Your agents can read all of it over MCP.`}
          />
        </Reveal>

        <div className="mt-14 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <Reveal className="min-w-0">
            <ul className="divide-y divide-border-subtle overflow-hidden rounded-2xl bg-surface/60 shadow-frame">
              {TRACKS.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/learn/${t.id}`}
                    className="group/row flex items-center gap-6 px-6 py-5 transition-colors duration-150 hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                  >
                    <span className="w-10 shrink-0 font-mono text-2xl text-faint tabular-nums transition-colors group-hover/row:text-brand-text">
                      {String(t.topics.length).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif-display text-2xl tracking-tight text-foreground">{t.title}</span>
                      <span className="mt-0.5 block truncate text-sm text-secondary">{t.tagline}</span>
                    </span>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-faint transition-transform duration-200 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 group-hover/row:text-foreground"
                      strokeWidth={1.5}
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
              <TextLink href="/learn">Browse every lesson</TextLink>
              <TextLink href="/map">Open the knowledge map</TextLink>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="min-w-0">
            <div className="flex h-full flex-col rounded-2xl bg-surface/60 p-6 shadow-frame">
              <p className="font-mono text-[11px] tracking-wider text-brand-text uppercase">For your agents</p>
              <h3 className="mt-4 text-lg font-medium text-foreground">A public MCP server, {tools} tools, no key.</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">
                Point Claude, Cursor or Grok at one URL and they can search lessons, plan a study path and read the
                graph instead of guessing.
              </p>
              <div className="mt-6">
                <CopyBlock label="mcp.json" code={SNIPPET} />
              </div>
              <div className="mt-auto pt-6">
                <TextLink href="/connect">Connection guide</TextLink>
              </div>
            </div>
          </Reveal>
        </div>
      </Frame>
    </section>
  );
}
