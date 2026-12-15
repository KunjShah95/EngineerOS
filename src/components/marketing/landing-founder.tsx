import { Frame } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";

/** A person, not a brand voice. Lifted from the README, where it started. */
export function LandingFounder() {
  return (
    <section>
      <Frame className="px-4 py-20 sm:px-8 md:py-28">
        <Reveal className="mx-auto max-w-2xl">
          <blockquote className="font-serif-display text-2xl leading-snug font-light tracking-[-0.015em] text-foreground md:text-3xl">
            “Everything was somewhere. Nothing was connected. Nothing remembered. I had architecture decisions from six
            months ago that I needed today, spread across Notion, a vault, GitHub issues and forty chat threads.{" "}
            <span className="text-brand-text">I was the glue, and I was failing at it.</span> So I built the thing I
            wanted.”
          </blockquote>
          <figcaption className="mt-8 flex items-center gap-4">
            <span
              aria-hidden
              className="flex size-11 items-center justify-center rounded-full bg-brand font-mono text-sm font-semibold text-brand-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]"
            >
              KS
            </span>
            <div className="text-sm">
              <p className="font-medium text-foreground">Kunj Shah</p>
              <p className="text-secondary">
                Built EngineerOS ·{" "}
                <a
                  href="https://github.com/KunjShah95"
                  className="underline decoration-border-default underline-offset-4 hover:decoration-brand focus-visible:outline-2 focus-visible:outline-brand"
                >
                  talk to me on GitHub
                </a>
              </p>
            </div>
          </figcaption>
        </Reveal>
      </Frame>
    </section>
  );
}
