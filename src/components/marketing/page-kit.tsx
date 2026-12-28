import { Divider, Eyebrow, Frame, PrimaryLink, SecondaryLink } from "@/components/marketing/primitives";
import { Reveal } from "@/components/marketing/reveal";
import { cn } from "@/lib/utils";

/**
 * Shared layout for the secondary marketing pages (product, use cases,
 * integrations, security, changelog, about). One hero shape, one section
 * shape, so the whole site reads as one document.
 */

export function PageHero({
  eyebrow,
  title,
  lede,
  primary = { href: "/register", label: "Start free" },
  secondary,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede: React.ReactNode;
  primary?: { href: string; label: string } | null;
  secondary?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <>
      <section>
        <Frame className="px-4 pt-16 pb-16 sm:px-8 md:pt-24 md:pb-24">
          <Reveal>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="mt-6 max-w-4xl font-serif-display text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.02] font-normal tracking-[-0.03em] text-balance text-foreground">
              {title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-secondary">{lede}</p>
            {primary || secondary ? (
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                {primary ? <PrimaryLink href={primary.href}>{primary.label}</PrimaryLink> : null}
                {secondary ? <SecondaryLink href={secondary.href}>{secondary.label}</SecondaryLink> : null}
              </div>
            ) : null}
          </Reveal>
          {children ? <div className="mt-14 md:mt-20">{children}</div> : null}
        </Frame>
      </section>
      <Divider />
    </>
  );
}

export function PageSection({
  id,
  eyebrow,
  title,
  body,
  children,
  className,
  last,
}: {
  id?: string;
  eyebrow?: string;
  title?: React.ReactNode;
  body?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  /** Skip the hatch divider after the final section. */
  last?: boolean;
}) {
  return (
    <>
      <section id={id} className="scroll-mt-24">
        <Frame className={cn("px-4 py-20 sm:px-8 md:py-28", className)}>
          {title ? (
            <Reveal className="max-w-2xl">
              {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
              <h2 className="mt-5 font-serif-display text-4xl leading-[1.05] font-normal tracking-[-0.025em] text-balance text-foreground md:text-5xl">
                {title}
              </h2>
              {body ? <p className="mt-5 max-w-xl text-base leading-relaxed text-secondary">{body}</p> : null}
            </Reveal>
          ) : null}
          {children ? <div className={cn(title && "mt-12 md:mt-14")}>{children}</div> : null}
        </Frame>
      </section>
      {last ? null : <Divider />}
    </>
  );
}

/** A raised panel on the frame. Outer radius 16px. */
export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl bg-surface/60 p-6 shadow-frame", className)}>{children}</div>;
}
