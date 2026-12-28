import { MarketingShell } from "@/components/marketing/marketing-shell";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Terms of Service",
  description: "The terms for using EngineerOS: your workspace, and connected apps like Claude.",
  path: "/terms",
});

const UPDATED = "2026-12-16";

const SECTIONS: { h: string; p: string[] }[] = [
  { h: "Using EngineerOS", p: ["EngineerOS provides a workspace for notes, tasks, projects and decision records, and a connector that lets Claude and other MCP clients use it on your behalf. By using it you agree to these terms."] },
  { h: "Your content", p: ["You own what you put in your workspace. You give us only the permission needed to store it and show it back to you. Where a workspace uses your own Supabase project, your data lives in that project."] },
  { h: "Acceptable use", p: ["Do not abuse the service, attempt to bypass rate limits, or use it to break the law. The connector is rate limited per client."] },
  { h: "Price", p: ["EngineerOS is free to use during early access. If paid plans are introduced later, you will be told in advance, nothing you already have will be charged for without your agreement, and you can export your data at any time."] },
  { h: "Connected apps", p: ["When you connect Claude or another app, it acts on your behalf within your permissions. You are responsible for the apps you allow, and you can disconnect them at any time in Settings."] },
  { h: "Changes and contact", p: ["We may update these terms and will change the date above when we do. Questions: open an issue at github.com/KunjShah95/engineeros."] },
];

export default function Page() {
  return (
    <MarketingShell>
      <article className="mx-auto w-full max-w-2xl px-4 py-20 sm:px-6 md:py-28">
        <p className="label-mono">Legal</p>
        <h1 className="mt-4 font-serif-display text-[clamp(2rem,4.5vw,3rem)] leading-[1.05] tracking-[-0.02em] text-foreground">
          Terms of Service
        </h1>
        <p className="figure-mono mt-3 text-[11px] text-faint">Last updated {UPDATED}</p>
        <div className="mt-10 space-y-9">
          {SECTIONS.map((s) => (
            <section key={s.h}>
              <h2 className="font-serif-display text-xl text-foreground">{s.h}</h2>
              {s.p.map((t) => (
                <p key={t} className="mt-3 text-[15px] leading-relaxed text-secondary">
                  {t}
                </p>
              ))}
            </section>
          ))}
        </div>
      </article>
    </MarketingShell>
  );
}
