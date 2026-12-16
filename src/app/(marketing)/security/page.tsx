import { Check, Minus } from "lucide-react";

import { LandingCta } from "@/components/marketing/landing-cta";
import { MarketingShell } from "@/components/marketing/marketing-shell";
import { PageHero, PageSection, Panel } from "@/components/marketing/page-kit";
import { Reveal } from "@/components/marketing/reveal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Security: how your workspace is protected",
  description:
    "Row-level security on every workspace table, OAuth 2.1 for the Claude connector, your own AI keys, no stored card details, and an honest list of what's not done yet.",
  path: "/security",
});

const SECTIONS: { title: string; points: string[] }[] = [
  {
    title: "Who can see your data",
    points: [
      "Every table that holds workspace content has Postgres row-level security turned on. Queries only return rows from workspaces you belong to.",
      "Workspace roles are owner, editor and viewer. Viewers can read but the database refuses their writes.",
      "Invites go by email or a token link, and membership is what the database checks, not the UI.",
    ],
  },
  {
    title: "Signing in",
    points: [
      "Accounts and sessions are handled by Supabase Auth. Sign in with email and password, or with GitHub.",
      "Passwords are never stored by EngineerOS itself.",
    ],
  },
  {
    title: "The Claude connector",
    points: [
      "Claude signs in with OAuth 2.1 and PKCE, and you approve it on a consent screen that shows where you'll be sent back to.",
      "Every call runs as you, under the same row-level security as the app. The connector has no tools that delete anything.",
      "Disconnect it from Settings → Integrations. An access token that was already issued stops working when it expires, within about an hour.",
    ],
  },
  {
    title: "AI and your content",
    points: [
      "When you ask the assistant something, only the text needed to answer is sent to the AI provider set for your workspace.",
      "Bring your own key and requests go to your own provider account. Keys are stored in your workspace and only its members can read them.",
      "Without an AI key, decision records aren't generated rather than invented.",
    ],
  },
  {
    title: "The web app",
    points: [
      "A strict Content-Security-Policy limits where the app can load code from and blocks it being framed by other sites.",
      "Public endpoints are rate limited per client.",
      "The code is open source on GitHub. CI runs lint, type checks, tests and a production build on every change.",
    ],
  },
  {
    title: "Payments and your data",
    points: [
      "EngineerOS doesn't store card details.",
      "Export your notes as Markdown from Settings whenever you like.",
      "You can ask for your account and data to be deleted through GitHub.",
    ],
  },
];

const NOT_YET = [
  "SOC 2 or ISO 27001 certification",
  "Single sign-on (SAML or OIDC) for teams",
  "An audit log of who changed what",
  "App-level encryption for stored AI keys, beyond the database's own protection",
];

export default function SecurityPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="Security"
        title={
          <>
            Your reasoning is sensitive. <em className="font-light text-brand-text italic">We treat it that way.</em>
          </>
        }
        lede="A workspace full of decisions says a lot about how your systems work. Here is exactly how it's protected, and what isn't in place yet."
        primary={null}
        secondary={{ href: "/privacy", label: "Read the privacy policy" }}
      />

      <PageSection>
        <div className="grid gap-x-12 gap-y-14 md:grid-cols-2">
          {SECTIONS.map((s, i) => (
            <Reveal key={s.title} delay={(i % 2) * 0.05}>
              <h2 className="font-serif-display text-2xl tracking-[-0.015em] text-foreground">{s.title}</h2>
              <ul className="mt-5 space-y-3.5">
                {s.points.map((p) => (
                  <li key={p} className="flex gap-3 text-sm leading-relaxed text-secondary">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand-text">
                      <Check className="size-3" strokeWidth={2} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </PageSection>

      <PageSection
        eyebrow="Not yet"
        title="What we don't have, said plainly."
        body="If one of these is a requirement for your team, tell us. It changes what gets built next."
      >
        <Reveal>
          <Panel className="max-w-2xl">
            <ul className="space-y-3.5">
              {NOT_YET.map((n) => (
                <li key={n} className="flex gap-3 text-sm text-secondary">
                  <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-base text-faint shadow-card">
                    <Minus className="size-3" strokeWidth={2} />
                  </span>
                  {n}
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-border-subtle pt-5 text-sm text-secondary">
              Found a vulnerability? Report it privately through{" "}
              <a
                href="https://github.com/KunjShah95/EngineerOS/security"
                className="text-foreground underline decoration-border-default underline-offset-4 hover:decoration-brand"
              >
                GitHub security advisories
              </a>
              .
            </p>
          </Panel>
        </Reveal>
      </PageSection>

      <LandingCta secondary={{ href: "/integrations", label: "See integrations" }} />
    </MarketingShell>
  );
}
