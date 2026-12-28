"use client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  /** Small mono label above the title, e.g. the section name. */
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  iconClassName?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  iconClassName,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5",
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {Icon ? (
          /* Not a filled rounded chip — that's the default-dashboard tell. A
             hairline square with the icon inside reads as a tool marking a
             panel, and it doesn't add a second color field to every page. */
          <span
            className={cn(
              "mt-1 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface shadow-card",
              iconClassName
            )}
          >
            <Icon className="size-4 text-secondary" strokeWidth={1.5} />
          </span>
        ) : null}
        <div className="min-w-0">
          {eyebrow ? <p className="label-mono mb-1">{eyebrow}</p> : null}
          <h1 className="font-serif-display text-[1.75rem] leading-tight md:text-3xl font-normal tracking-[-0.025em] text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-secondary">{description}</p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex max-w-full min-w-0 shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
