import { Eyebrow, Frame, PrimaryLink, SecondaryLink } from "@/components/marketing/primitives";
import { AskDemo } from "@/components/marketing/ask-demo";

/**
 * The job, in one line, then the product doing it. No glow-behind-a-headline:
 * the window below the fold line is the hero.
 */
export function LandingHero() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Light comes from one place: a warm arc rising behind the product window. */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-[22rem] left-1/2 -z-10 h-[60rem] w-[120rem] max-w-none -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--brand)_16%,transparent),transparent)] opacity-80 md:top-[20rem]"
      />
      <Frame className="px-4 pt-32 pb-16 sm:px-8 md:pt-40 md:pb-24">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
          <div>
            <Eyebrow>Engineering memory for people who ship</Eyebrow>
            <h1 className="mt-6 font-serif-display text-5xl leading-[1.02] font-normal tracking-[-0.035em] text-foreground sm:text-6xl md:text-7xl">
              Remember <em className="font-light text-brand-text italic">why</em> you built it that way.
            </h1>
          </div>
          <div className="lg:pb-2">
            <p className="max-w-md text-lg leading-relaxed text-secondary">
              EngineerOS turns merged PRs, pasted chats and notes into decision records. Ask your workspace anything
              and the answer cites the exact PR, note or task it came from.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryLink href="/register">Start free</PrimaryLink>
              <SecondaryLink href="#how">See how it works</SecondaryLink>
            </div>
          </div>
        </div>

        <div id="demo" className="mt-14 scroll-mt-28 md:mt-20">
          <AskDemo />
        </div>

        <p className="mt-6 text-center font-mono text-[11px] tracking-wide text-faint">
          Free for one person · Bring your own AI key · Your data in your own Supabase
        </p>
      </Frame>
    </section>
  );
}
