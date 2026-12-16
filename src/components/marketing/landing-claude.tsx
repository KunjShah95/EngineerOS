"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { FileText, Scale, Search } from "lucide-react";

import { CopyBlock } from "@/components/marketing/copy-block";
import { Frame, SectionHeading, TextLink, Window } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";
import { ease } from "@/lib/motion";
import { SITE_URL } from "@/lib/site";

const CONNECTOR_URL = `${SITE_URL}/api/mcp/workspace`;

/**
 * The Claude connector, shown working: a question, the tool call Claude makes
 * into the workspace, and a cited answer. The three beats play once, in
 * order, when the panel scrolls into view.
 */
export function LandingClaude() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  const reduce = useReducedMotion();
  const beat = (i: number) => ({
    initial: reduce ? false : { opacity: 0, y: 8 },
    animate: inView || reduce ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.45, ease: ease.out, delay: 0.15 + i * 0.7 },
  });

  return (
    <section id="claude">
      <Frame className="px-4 py-20 sm:px-8 md:py-32">
        <Reveal>
          <SectionHeading
            eyebrow="Claude connector"
            title="Ask Claude. It reads your decisions first."
            body="Add EngineerOS to Claude with one URL and sign in once. Claude searches your notes, tasks and decision records before it answers, links the sources it used, and can file what it learns back into your workspace."
          />
        </Reveal>

        <div className="mt-14 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <Reveal className="min-w-0">
            <div ref={ref}>
              <Window title="Claude" meta={<span className="font-mono">EngineerOS connected</span>}>
                <div className="space-y-4 p-4 sm:p-5">
                  <motion.div {...beat(0)} className="ml-auto w-fit max-w-[85%] rounded-xl bg-surface px-3.5 py-2.5 text-sm text-foreground shadow-card">
                    Should we put sessions back in Redis? Latency is up again.
                  </motion.div>

                  <motion.div {...beat(1)} className="rounded-xl bg-base/60 p-3 shadow-card">
                    <p className="flex items-center gap-2 font-mono text-[11px] text-secondary">
                      <Search className="size-3.5 text-brand-text" strokeWidth={1.5} />
                      search_workspace
                      <span className="text-faint">&ldquo;redis sessions&rdquo;</span>
                    </p>
                    <ul className="mt-2.5 space-y-1.5 text-[13px]">
                      <li className="flex items-center gap-2 text-foreground">
                        <Scale className="size-3.5 shrink-0 text-faint" strokeWidth={1.5} />
                        <span className="truncate">Replace Redis session store</span>
                        <span className="ml-auto shrink-0 font-mono text-[10px] text-faint">decision</span>
                      </li>
                      <li className="flex items-center gap-2 text-foreground">
                        <FileText className="size-3.5 shrink-0 text-faint" strokeWidth={1.5} />
                        <span className="truncate">Incident: mass logout on deploy</span>
                        <span className="ml-auto shrink-0 font-mono text-[10px] text-faint">note</span>
                      </li>
                    </ul>
                  </motion.div>

                  <motion.div {...beat(2)} className="max-w-[92%] text-sm leading-relaxed text-secondary">
                    <p>
                      <span className="text-foreground">Probably not.</span> You moved sessions to Postgres in PR #214
                      after a Redis failover logged everyone out twice
                      <Cite n={1} />. The decision says to revisit only if auth p95 goes above 40&nbsp;ms
                      <Cite n={2} />. Check that first: the slowdown may be somewhere else.
                    </p>
                  </motion.div>
                </div>
              </Window>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="min-w-0">
            <div className="flex h-full flex-col rounded-2xl bg-surface/60 p-6 shadow-frame">
              <p className="font-mono text-[11px] tracking-wider text-brand-text uppercase">Set up in a minute</p>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-secondary">
                <li>
                  <span className="mr-2 font-mono text-xs text-faint">01</span>In Claude, open Settings → Connectors.
                </li>
                <li>
                  <span className="mr-2 font-mono text-xs text-faint">02</span>Add a custom connector with this URL.
                </li>
                <li>
                  <span className="mr-2 font-mono text-xs text-faint">03</span>Sign in to EngineerOS and allow access.
                </li>
              </ol>
              <div className="mt-6">
                <CopyBlock label="Connector URL" code={CONNECTOR_URL} />
              </div>
              <p className="mt-4 text-xs leading-relaxed text-faint">
                Runs as you, under the same permissions as the app. No delete tools.
              </p>
              <div className="mt-auto pt-6">
                <TextLink href="/connect">Connector guide</TextLink>
              </div>
            </div>
          </Reveal>
        </div>
      </Frame>
    </section>
  );
}

function Cite({ n }: { n: number }) {
  return (
    <sup className="ml-0.5 inline-flex size-4 -translate-y-px items-center justify-center rounded bg-brand/15 align-middle font-mono text-[9px] text-brand-text">
      {n}
    </sup>
  );
}
