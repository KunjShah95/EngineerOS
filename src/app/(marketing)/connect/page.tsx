import { CopyBlock } from "@/components/marketing/copy-block";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { listWorkspaceToolSummaries } from "@/lib/mcp/workspace-tools";
import { pageMeta } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const metadata = pageMeta({
  title: "Connect Claude to EngineerOS",
  description:
    "Add EngineerOS as a Claude connector: sign in once and Claude can search your notes and decisions, capture findings and manage tasks.",
  path: "/connect",
});

const WORKSPACE_URL = `${SITE_URL}/api/mcp/workspace`;
const CLAUDE_CODE_WORKSPACE = `claude mcp add --transport http engineeros ${WORKSPACE_URL}
# then run /mcp inside Claude Code and pick "Authenticate"`;

const STEPS = [
  {
    n: "01",
    title: "Add a custom connector",
    body: "In Claude, open Settings → Connectors, choose Add custom connector, and paste the URL below.",
  },
  {
    n: "02",
    title: "Sign in to EngineerOS",
    body: "Claude opens EngineerOS. Log in with your usual account and review what the connector can do.",
  },
  {
    n: "03",
    title: "Ask about your work",
    body: "“Why did we drop Redis sessions?” Claude searches your notes and decisions and links its sources.",
  },
];

const CURSOR = `{
  "mcpServers": {
    "engineeros": { "url": "${WORKSPACE_URL}" }
  }
}`;

export default function ConnectPage() {
  const workspaceTools = listWorkspaceToolSummaries();
  return (
    <MarketingShell>
      <section className="mx-auto w-full max-w-4xl px-4 pt-14 pb-24 sm:px-6 md:pt-20">
        <p className="label-mono">Connect</p>
        <h1 className="mt-5 max-w-3xl font-serif-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.02] tracking-[-0.02em] text-foreground">
          Ask Claude about your own engineering history.
        </h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-secondary">
          Add EngineerOS as a connector and sign in once. Claude can then search your notes, tasks and decision
          records, save what it finds, and move work across your board, all as you and inside your own workspace.
        </p>

        <section id="claude" className="mt-10 scroll-mt-28">
          <ol className="grid gap-3 sm:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-xl bg-elevated p-5 shadow-card">
                <span className="figure-mono text-xs text-accent">{s.n}</span>
                <h2 className="mt-3 text-[15px] font-medium text-foreground">{s.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-secondary">{s.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-6 space-y-4">
            <CopyBlock label="Connector URL" code={WORKSPACE_URL} />
            <CopyBlock label="Claude Code" code={CLAUDE_CODE_WORKSPACE} />
          </div>

          <h2 className="mt-12 font-serif-display text-2xl tracking-[-0.01em] text-foreground">What Claude can do</h2>
          <dl className="mt-4 divide-y divide-border-subtle overflow-hidden rounded-xl bg-elevated shadow-card">
            {workspaceTools.map((t) => (
              <div key={t.name} className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-6">
                <dt className="flex items-center gap-2 font-mono text-[13px] text-foreground">
                  {t.name}
                  {t.writes ? (
                    <span className="rounded-full bg-accent-muted px-1.5 py-px font-sans text-[10px] font-medium text-accent">
                      writes
                    </span>
                  ) : null}
                </dt>
                <dd className="text-sm leading-relaxed text-secondary">{t.description}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-secondary">
            <li>Sign-in is OAuth 2.1 with PKCE. Claude never sees your password.</li>
            <li>
              Every call runs as you under the same row-level security as the app, so Claude sees exactly what you
              see. Viewers can read but not write.
            </li>
            <li>There are no delete tools. Disconnect any time in Settings → Integrations.</li>
          </ul>
        </section>

        <h2 className="mt-16 font-serif-display text-2xl tracking-[-0.01em] text-foreground">Other MCP clients</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
          Any client that supports remote MCP servers with OAuth can connect the same way: it finds the sign-in page from
          the server&rsquo;s metadata and asks you to allow access.
        </p>
        <div className="mt-4">
          <CopyBlock label=".cursor/mcp.json" code={CURSOR} />
        </div>
      </section>
    </MarketingShell>
  );
}
