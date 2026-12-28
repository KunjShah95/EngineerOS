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

/**
 * Connectors that pair well with EngineerOS inside the same Claude chat.
 * Claude calls them side by side, so one request can span all of them.
 */
const PAIRINGS = [
  {
    name: "Composio",
    url: "https://connect.composio.dev/mcp",
    what: "One connector, 1,000+ apps: Gmail, Google Calendar, Slack, GitHub, Notion, Linear and more, with sign-in handled for you.",
    example: "“Turn my unread emails into inbox items in EngineerOS and file the urgent ones as tasks due today.”",
  },
  {
    name: "Wispr Flow",
    url: "https://api.wisprflow.ai/connect/mcp",
    what: "Your dictation history, meeting notes and calendar from Wispr Flow, read-only.",
    example: "“Pull the action items from today's meetings in Wispr Flow and add them to my EngineerOS inbox.”",
  },
];

const PROMPTS = [
  "What's on my plate today? Then log: slept 7 hours, mood 6, ran 30 minutes.",
  "Brain dump: call the dentist, renew passport, idea for a blog post on caching. Put it all in my inbox.",
  "Run my weekly review with me. Start from the facts, then ask me to score each area.",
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

        <section id="life" className="mt-16 scroll-mt-28">
          <h2 className="font-serif-display text-2xl tracking-[-0.01em] text-foreground">Run your day from Claude</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            The same connector reaches your Life OS: today&rsquo;s plan, the daily check-in, the inbox and the weekly
            review. Try asking:
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            {PROMPTS.map((p) => (
              <li key={p} className="rounded-xl bg-elevated p-4 text-sm leading-relaxed text-foreground shadow-card">
                &ldquo;{p}&rdquo;
              </li>
            ))}
          </ul>
        </section>

        <section id="pair" className="mt-16 scroll-mt-28">
          <h2 className="font-serif-display text-2xl tracking-[-0.01em] text-foreground">Pair it with other connectors</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Claude can use several connectors in one conversation. Add these next to EngineerOS and a single request can
            read from your email, calendar or meetings and write the result into your workspace.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {PAIRINGS.map((p) => (
              <article key={p.name} className="rounded-xl bg-elevated p-5 shadow-card">
                <h3 className="text-[15px] font-medium text-foreground">{p.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-secondary">{p.what}</p>
                <p className="mt-3 text-sm italic leading-relaxed text-foreground">{p.example}</p>
                <div className="mt-4">
                  <CopyBlock label="Connector URL" code={p.url} />
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="voice" className="mt-16 scroll-mt-28">
          <h2 className="font-serif-display text-2xl tracking-[-0.01em] text-foreground">Talk instead of type</h2>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-secondary">
            <li>
              <span className="text-foreground">Built in.</span> The mic button on Today and Inbox turns speech into
              text in your browser. Say &ldquo;slept seven and a half hours, mood 7, call mum&rdquo; and the numbers go to
              your check-in while &ldquo;call mum&rdquo; lands in the inbox. Where the browser has no speech recognition
              (Firefox), it records the clip and transcribes it with Whisper through your workspace&rsquo;s AI key.
            </li>
            <li>
              <span className="text-foreground">Wispr Flow, OpenWhispr, or your OS.</span> System-wide dictation types
              into any EngineerOS text box, and into Claude, so a spoken request can reach every connector at once.
            </li>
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
