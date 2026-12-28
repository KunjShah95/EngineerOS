"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Activity, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DictateButton } from "@/components/life/DictateButton";
import { useCreateCapture } from "@/hooks/useCaptures";
import { useLogMetrics, useMetricEntries, useMetrics } from "@/hooks/useLife";
import { parseCheckin } from "@/lib/life/checkin-parser";
import { cn } from "@/lib/utils";
import type { Metric } from "@/types/database";

/**
 * The daily check-in: a few numbers about how today went. Type them, tap them
 * or say them ("slept 7 hours, mood 6, ran 30 minutes"). Anything said that
 * isn't a check-in value lands in the Inbox.
 */
export function CheckinCard({ workspaceId, date }: { workspaceId: string; date: string }) {
  const { data: metrics } = useMetrics(workspaceId);
  const { data: entries } = useMetricEntries(workspaceId, date, date);
  const log = useLogMetrics(workspaceId);
  const capture = useCreateCapture(workspaceId);

  const saved = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of entries ?? []) m[e.metric_id] = Number(e.value);
    return m;
  }, [entries]);

  const [draft, setDraft] = useState<Record<string, string>>({});
  const value = (id: string) => draft[id] ?? (saved[id] !== undefined ? String(saved[id]) : "");
  const dirty = Object.keys(draft).some((id) => draft[id] !== (saved[id] !== undefined ? String(saved[id]) : ""));

  const save = async (override?: Record<string, string>) => {
    const source = override ?? draft;
    const values: Record<string, number | null> = {};
    for (const [id, raw] of Object.entries(source)) {
      values[id] = raw.trim() === "" ? null : Number(raw);
    }
    if (Object.keys(values).length === 0) return;
    try {
      await log.mutateAsync({ date, values });
      setDraft({});
      toast.success("Check-in saved");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const onSpoken = async (text: string) => {
    const parsed = parseCheckin(text);
    const byKey = new Map((metrics ?? []).map((m) => [m.key, m]));
    const next: Record<string, string> = { ...draft };
    for (const [key, v] of Object.entries(parsed.values)) {
      const m = byKey.get(key);
      if (m && v !== undefined) next[m.id] = String(v);
    }
    const found = Object.keys(next).length > Object.keys(draft).length;
    for (const item of parsed.rest) {
      await capture.mutateAsync({ raw_text: item }).catch(() => undefined);
    }
    if (parsed.rest.length > 0) {
      toast.message(`${parsed.rest.length} item${parsed.rest.length === 1 ? "" : "s"} sent to Inbox`, {
        description: parsed.rest.join(" · "),
      });
    }
    if (found) await save(next);
    else if (parsed.rest.length === 0) toast.message("Didn't catch any check-in values", { description: text });
  };

  const doneCount = (metrics ?? []).filter((m) => saved[m.id] !== undefined).length;

  return (
    <section className="rounded-xl bg-elevated p-4 shadow-card">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Activity className="size-4 text-accent" strokeWidth={1.5} />
          Check-in
          {metrics && metrics.length > 0 ? (
            <span className="text-xs font-normal text-faint">
              {doneCount}/{metrics.length}
            </span>
          ) : null}
        </h2>
        <DictateButton onText={(t) => void onSpoken(t)} label="Say it" />
      </header>

      <div className="space-y-3">
        {(metrics ?? []).map((m) => (
          <MetricRow key={m.id} metric={m} value={value(m.id)} onChange={(v) => setDraft((d) => ({ ...d, [m.id]: v }))} />
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-[11px] text-faint">Try: “slept 7 hours, mood 6, ran 30 minutes”</p>
        <Button size="sm" onClick={() => void save()} disabled={!dirty || log.isPending}>
          <Check className="size-3.5" strokeWidth={1.5} />
          Save
        </Button>
      </div>
    </section>
  );
}

function MetricRow({ metric, value, onChange }: { metric: Metric; value: string; onChange: (v: string) => void }) {
  if (metric.kind === "scale") {
    const lo = metric.min_value ?? 1;
    const hi = metric.max_value ?? 9;
    const steps = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    return (
      <div>
        <p className="mb-1.5 text-xs font-medium text-secondary">{metric.label}</p>
        <div className="flex gap-1" role="radiogroup" aria-label={metric.label}>
          {steps.map((n) => {
            const active = value === String(n);
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange(active ? "" : String(n))}
                className={cn(
                  "h-8 min-w-0 flex-1 rounded-md text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  active ? "bg-accent text-white" : "bg-foreground/[0.06] text-secondary hover:bg-foreground/10 hover:text-foreground"
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-secondary">{metric.label}</span>
      <span className="flex items-center gap-1.5">
        <Input
          type="number"
          inputMode="decimal"
          min={metric.min_value ?? 0}
          max={metric.max_value ?? undefined}
          step={metric.unit === "h" ? 0.25 : 1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-20 text-right tabular-nums"
          aria-label={metric.label}
        />
        <span className="w-6 text-xs text-faint">{metric.unit ?? ""}</span>
      </span>
    </label>
  );
}
