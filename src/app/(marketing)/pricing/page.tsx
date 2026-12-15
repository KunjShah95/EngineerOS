
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { PlanGrid } from "@/components/marketing/plan-grid";
import { Divider, Eyebrow, Frame, PrimaryLink } from "@/components/marketing/primitives";
import { PLANS, PLAN_ORDER } from "@/lib/saas/plans";
import { appOrigin } from "@/lib/app-url";

export const metadata = {
  title: "Pricing — EngineerOS",
  description:
    "Free for one person, Pro for more context, Team for shared memory. Bring your own AI key on any plan and the assistant limit disappears.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing — EngineerOS",
    description:
      "Plans for EngineerOS. Unlimited notes, tasks and search on every tier — plans add collaborators, workspaces and AI volume.",
    type: "website",
  },
};

export default function PricingPage() {
  const origin = appOrigin();
  return (
    <>
      {/* Offers carry live prices from the same catalog the app enforces, so the
          search-result price and the checkout price can't diverge. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: "EngineerOS",
            description:
              "An AI-native workspace for notes, tasks, projects and daily journaling, with semantic search, a knowledge graph, and a cited AI assistant.",
            ...(origin ? { url: `${origin}/pricing` } : {}),
            offers: PLAN_ORDER.map((id) => {
              const plan = PLANS[id];
              return {
                "@type": "Offer",
                name: `${plan.name} plan`,
                price: plan.price.monthly,
                priceCurrency: "USD",
                category: plan.price.monthly === 0 ? "Free" : "Subscription",
                description: plan.tagline,
              };
            }),
          }),
        }}
      />
      <div className="min-h-screen bg-base text-foreground">
      <MarketingNav />
      <main>
        <Frame className="px-4 pt-36 pb-16 sm:px-8 md:pt-44">
          <header className="max-w-3xl">
            <Eyebrow>Pricing</Eyebrow>
            <h1 className="mt-6 font-serif-display text-5xl leading-[1.02] font-normal tracking-[-0.035em] text-foreground md:text-7xl">
              Your notes are free. <em className="font-light text-brand-text italic">Always.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-secondary">
              Every plan includes unlimited notes, tasks, projects, daily notes, semantic search and the knowledge
              graph. Plans buy collaboration, separate contexts and AI volume, never your own data back.
            </p>
          </header>
          <div className="mt-16">
            <PlanGrid />
          </div>
        </Frame>
        <Divider />
        <Frame className="grid gap-px bg-border-subtle md:grid-cols-2">
          <section className="bg-base px-4 py-14 sm:px-8">
            <p className="font-mono text-[11px] tracking-wider text-brand-text uppercase">Your key</p>
            <h2 className="mt-4 text-xl font-medium text-foreground">One AI key, no assistant limit</h2>
            <p className="mt-3 text-sm leading-relaxed text-secondary">
              Every AI feature (assistant, semantic search, PDF chat, voice transcription) works with your own provider
              key. Save one in Settings and assistant usage stops counting against any plan, because it is billed to
              your provider account, not to us. You are never charged twice for the same tokens. Without a key, the
              assistant falls back to local keyword retrieval and extractive answers.
            </p>
          </section>
          <section className="bg-base px-4 py-14 sm:px-8">
            <p className="font-mono text-[11px] tracking-wider text-brand-text uppercase">Your database</p>
            <h2 className="mt-4 text-xl font-medium text-foreground">Self-hosting</h2>
            <p className="mt-3 text-sm leading-relaxed text-secondary">
              EngineerOS runs against your own Supabase project. Deploy it, keep your data on your own account, and
              there is nothing to pay us. Plans apply to hosted workspaces once billing is configured; an instance
              that hasn&apos;t enabled it enforces no limits.
            </p>
          </section>
        </Frame>
        <Divider />
        <Frame className="px-4 py-24 text-center sm:px-8">
          <h2 className="font-serif-display text-4xl tracking-[-0.03em] text-foreground md:text-5xl">
            Start with one repo.
          </h2>
          <div className="mt-8 flex justify-center">
            <PrimaryLink href="/register">Create your workspace</PrimaryLink>
          </div>
        </Frame>
      </main>
      <MarketingFooter />
      </div>
    </>
  );
}
