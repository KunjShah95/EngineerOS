import { Frame, PrimaryLink, SecondaryLink } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";

export function LandingCta() {
  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-30rem] left-1/2 -z-10 h-[50rem] w-[90rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--brand)_14%,transparent),transparent)]"
      />
      <Frame className="px-4 py-24 text-center sm:px-8 md:py-36">
        <Reveal>
          <h2 className="mx-auto max-w-3xl font-serif-display text-4xl leading-[1.04] font-normal tracking-[-0.03em] text-foreground md:text-6xl">
            Stop re-deciding what you <em className="font-light text-brand-text italic">already decided.</em>
          </h2>
          <p className="mx-auto mt-6 max-w-md text-lg leading-relaxed text-secondary">
            Link one repo. Your next merged PR becomes the first page of your team&apos;s memory.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <PrimaryLink href="/register">Start free</PrimaryLink>
            <SecondaryLink href="/learn">Read a free lesson first</SecondaryLink>
          </div>
        </Reveal>
      </Frame>
    </section>
  );
}
