import { cn } from "@/lib/utils";

/** The product mark: a prompt. One glyph, used everywhere the logo appears. */
export function BrandMark({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "figure-mono flex shrink-0 items-center justify-center bg-accent leading-none font-semibold text-accent-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_1px_2px_rgb(0_0_0/0.2)]",
        size === "lg" ? "size-11 rounded-xl text-base" : "size-6 rounded-md text-[11px]",
        className
      )}
    >
      &gt;_
    </span>
  );
}
