import { initialsOf } from "@/hooks/useAssignees";
import { cn } from "@/lib/utils";

/** Round avatar for an assignee: their picture, or initials on a tinted disc. */
export function AssigneeAvatar({
  name,
  url,
  className,
}: {
  name: string;
  url?: string | null;
  className?: string;
}) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote avatar of unknown host
      <img
        src={url}
        alt=""
        className={cn("size-6 shrink-0 rounded-full object-cover ring-1 ring-black/5", className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full bg-accent/15 text-[10px] font-semibold text-accent",
        className
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
