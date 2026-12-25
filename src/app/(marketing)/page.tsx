import { MarketingNav } from "@/components/marketing/marketing-nav";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { Divider } from "@/components/marketing/primitives";
import { LandingHero } from "@/components/marketing/landing-hero";
import { LandingHow } from "@/components/marketing/landing-how";
import { LandingFeatures } from "@/components/marketing/landing-features";
import { LandingTrust } from "@/components/marketing/landing-trust";
import { LandingClaude } from "@/components/marketing/landing-claude";
import { LandingFounder } from "@/components/marketing/landing-founder";
import { LandingOffer } from "@/components/marketing/landing-offer";
import { LandingFaq } from "@/components/marketing/landing-faq";
import { LandingCta } from "@/components/marketing/landing-cta";
import { FAQS } from "@/components/marketing/faq-data";

const TITLE = "EngineerOS — remember why you built it that way";
const DESCRIPTION =
  "EngineerOS turns merged PRs, pasted chats and notes into decision records, and answers questions about your engineering work with citations. Notes, tasks and projects in one workspace. Free for one person.";

export const metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: {
    canonical: "https://engineeros-delta.vercel.app",
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "EngineerOS",
    locale: "en_US",
    url: "https://engineeros-delta.vercel.app",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "EngineerOS — decision records and cited answers for engineering teams",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og-image.png"],
  },
};

export default function LandingPage() {
  const BASE = "https://engineeros-delta.vercel.app";
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "EngineerOS",
            description:
              "Engineering memory: merged PRs, pasted chats and notes become decision records, and an AI assistant answers questions about your work with citations. Notes, tasks, projects and daily notes in one workspace.",
            url: BASE,
            applicationCategory: "ProductivityApplication",
            operatingSystem: "Web",
            dateModified: "2026-08-06",
            featureList: [
              "Decision records captured from merged GitHub PRs",
              "Related-decision hints while writing tasks",
              "Stale-decision conflict alerts",
              "Ask your notes as of a past date",
              "Today view with daily check-in and habits",
              "Inbox with voice capture",
              "Life areas and weekly review",
              "Claude connector (MCP) for your workspace",
              "Semantic search powered by embeddings",
              "AI assistant with source citations",
              "Knowledge graph with wikilinks",
              "Kanban task boards",
              "Daily notes with auto-rollover",
              "Automation rules for recurring tasks",
              "Self-hosted data via Supabase",
              "GitHub integration",
              "PDF chat",
              "Voice notes",
            ],
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
              availability: "https://schema.org/InStock",
              description: "Free to start — unlimited notes, tasks, and daily entries",
            },
            author: {
              "@type": "Organization",
              name: "EngineerOS",
              url: BASE,
            },
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "EngineerOS",
            url: BASE,
            description:
              "AI-native workspace for notes, tasks, projects, and daily work — with semantic search, knowledge graph, and AI assistant with citations.",
            dateModified: "2026-08-06",
            potentialAction: {
              "@type": "SearchAction",
              target: {
                "@type": "EntryPoint",
                urlTemplate: `${BASE}/notes?q={search_term_string}`,
              },
              "query-input": "required name=search_term_string",
            },
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQS.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "EngineerOS",
            url: BASE,
            description: "AI-native workspace for engineers, researchers, and builders",
            logo: {
              "@type": "ImageObject",
              url: `${BASE}/icon.svg`,
              width: 512,
              height: 512,
            },
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer support",
              url: "https://github.com/KunjShah95",
            },
            sameAs: [
              "https://github.com/KunjShah95",
            ],
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: "How to set up EngineerOS",
            description: "Set up EngineerOS in 3 steps — create a Supabase project, connect it to EngineerOS, and start taking notes with semantic search.",
            totalTime: "PT15M",
            step: [
              {
                "@type": "HowToStep",
                name: "Create a Supabase project",
                text: "Sign up for a free Supabase account and create a new project. Enable the pgvector extension in your database.",
                url: "https://supabase.com",
              },
              {
                "@type": "HowToStep",
                name: "Connect to EngineerOS",
                text: "Create a free EngineerOS account and enter your Supabase project URL and anon key in the settings.",
                url: `${BASE}/register`,
              },
              {
                "@type": "HowToStep",
                name: "Start taking notes",
                text: "Create your first note, task, or daily entry. EngineerOS automatically indexes everything for semantic search and builds your knowledge graph.",
              },
            ],
          }),
        }}
      />
      <div className="min-h-screen bg-base text-foreground">
        <MarketingNav />
        <main>
          <LandingHero />
          <Divider />
          <LandingHow />
          <Divider />
          <LandingFeatures />
          <Divider />
          <LandingTrust />
          <Divider />
          <LandingClaude />
          <Divider />
          <LandingFounder />
          <Divider />
          <LandingOffer />
          <Divider />
          <LandingFaq />
          <Divider />
          <LandingCta />
        </main>
        <MarketingFooter />
      </div>
    </>
  );
}
