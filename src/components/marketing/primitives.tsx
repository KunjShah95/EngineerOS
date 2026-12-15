import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Building blocks shared by every public page. The page sits between two
 * hairline rails (the "frame"); sections are separated by hatch strips rather
 * than background colour changes, so the whole site reads as one drawing.
 */

export function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative mx-auto w-full max-w-6xl border-x border-border-subtle/70", className)}>
      {children}
    </div>
  );
}

/** Hatch strip between sections. Purely structural. */
export function Divider({ className }: { className?: string }) {
  return (
    <div aria-hidden className="border-y border-border-subtle/70">
      <Frame className={cn("bg-hatch h-8", className)}>{null}</Frame>
    </div>
  );
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-faint uppercase", className)}>
      <span aria-hidden className="size-1.5 rounded-[2px] bg-brand" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  body,
  className,
  align = "left",
}: {
  eyebrow: string;
  title: React.ReactNode;
  body?: React.ReactNode;
  className?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center [&>p:first-child]:justify-center", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-5 font-serif-display text-4xl leading-[1.05] font-normal tracking-[-0.025em] text-foreground md:text-5xl">
        {title}
      </h2>
      {body ? (
        <p className={cn("mt-5 max-w-xl text-base leading-relaxed text-secondary", align === "center" && "mx-auto")}>
          {body}
        </p>
      ) : null}
    </div>
  );
}

const btnBase =
  "group/btn inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium whitespace-nowrap transition-[background-color,transform,box-shadow] duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** The primary action. Ember fill, ink text, depth from shadows only. */
export function PrimaryLink({
  href,
  children,
  className,
  arrow = true,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  arrow?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        btnBase,
        "bg-brand text-brand-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_1px_2px_rgb(0_0_0/0.25),0_0_0_1px_color-mix(in_srgb,var(--brand)_70%,black)] hover:bg-[color-mix(in_srgb,var(--brand)_88%,white)]",
        className
      )}
    >
      {children}
      {arrow ? (
        <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover/btn:translate-x-0.5" strokeWidth={1.75} />
      ) : null}
    </Link>
  );
}

export function SecondaryLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(btnBase, "bg-elevated text-foreground shadow-frame hover:bg-surface-hover", className)}
    >
      {children}
    </Link>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group/tl inline-flex items-center gap-1.5 rounded text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <span className="underline decoration-border-default underline-offset-4 transition-colors group-hover/tl:decoration-brand">
        {children}
      </span>
      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/tl:translate-x-0.5" strokeWidth={1.75} />
    </Link>
  );
}

/** Window chrome for coded product mocks. Outer 14px − 6px padding = inner 8px. */
export function Window({
  title,
  meta,
  children,
  className,
}: {
  title: string;
  meta?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl bg-surface/80 p-1.5 shadow-lift backdrop-blur", className)}>
      <div className="flex items-center gap-3 px-2.5 pt-1 pb-2.5">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-border-default" />
          <span className="size-2.5 rounded-full bg-border-default" />
          <span className="size-2.5 rounded-full bg-border-default" />
        </span>
        <span className="truncate font-mono text-[11px] text-faint">{title}</span>
        {meta ? <span className="ml-auto shrink-0">{meta}</span> : null}
      </div>
      <div className="overflow-hidden rounded-lg border border-border-subtle bg-base">{children}</div>
    </div>
  );
}
