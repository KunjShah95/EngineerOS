"use client";

import { Loader2, Mic, Square } from "lucide-react";
import { toast } from "sonner";

import { useDictation } from "@/hooks/useDictation";
import { cn } from "@/lib/utils";

/** Mic button: speak, and the transcript is handed to `onText`. */
export function DictateButton({
  onText,
  label = "Speak",
  className,
}: {
  onText: (text: string) => void;
  label?: string;
  className?: string;
}) {
  const d = useDictation({ onFinal: onText, onError: (m) => toast.error(m) });
  if (!d.supported) return null;
  const listening = d.state === "listening";
  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <button
        type="button"
        onClick={d.toggle}
        disabled={d.state === "transcribing"}
        aria-pressed={listening}
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          listening
            ? "bg-danger/15 text-danger"
            : "bg-surface-hover text-secondary hover:text-foreground"
        )}
      >
        {d.state === "transcribing" ? (
          <Loader2 className="size-3.5 animate-spin" strokeWidth={1.5} />
        ) : listening ? (
          <Square className="size-3 fill-current" strokeWidth={1.5} />
        ) : (
          <Mic className="size-3.5" strokeWidth={1.5} />
        )}
        {d.state === "transcribing" ? "Transcribing…" : listening ? "Stop" : label}
      </button>
      {listening && d.interim ? (
        <span className="min-w-0 truncate text-xs text-faint" aria-live="polite">
          {d.interim}
        </span>
      ) : null}
    </div>
  );
}
