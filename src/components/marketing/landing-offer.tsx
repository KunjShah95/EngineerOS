import { Frame, SectionHeading } from "@/components/marketing/primitives";
import { PlanGrid } from "@/components/marketing/plan-grid";
import { Reveal } from "@/components/marketing/reveal";

export function LandingOffer() {
  return (
    <section id="plans" className="scroll-mt-16">
      <Frame className="px-4 py-20 sm:px-8 md:py-32">
        <Reveal>
          <SectionHeading
            eyebrow="Pricing"
            title={
              <>
                Free for one person.{" "}
                <em className="font-light text-brand-text italic">Pay when the team needs the same memory.</em>
              </>
            }
          />
        </Reveal>
        <Reveal delay={0.06} className="mt-12">
          <PlanGrid />
        </Reveal>
        <p className="mt-6 text-sm text-secondary">
          Questions about a plan? Open an issue on{" "}
          <a
            href="https://github.com/KunjShah95/EngineerOS"
            className="text-foreground underline decoration-border-default underline-offset-4 hover:decoration-brand"
          >
            GitHub
          </a>{" "}
          and Kunj answers it personally.
        </p>
      </Frame>
    </section>
  );
}
