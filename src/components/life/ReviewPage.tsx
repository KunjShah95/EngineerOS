"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, ClipboardCheck, Save, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shell/PageHeader";
import { AreaIcon } from "@/components/life/AreaIcon";
import { LifeSchemaNotice } from "@/components/life/LifeSchemaNotice";
import { useHabitEntries, useHabits } from "@/hooks/useHabits";
import {
  isLifeSchemaMissing,
  useAreaItems,
  useLifeAreas,
  useMetricEntries,
  useMetrics,
  useReviews,
  useSaveReview,
} from "@/hooks/useLife";
import { useTasks } from "@/hooks/useTasks";
import { useWorkspace } from "@/hooks/useWorkspace";
import { addDays, formatWeekRange, today as todayIso, weekStart } from "@/lib/life/dates";
import { summarizeWeek } from "@/lib/life/review";
import { cn } from "@/lib/utils";
import type { Review } from "@/types/database";

/**
 * The weekly review: the step that turns a pile of lists into a system.
 * Facts first (what the week left behind), then a 1-10 per area, then three
 * questions that should end in a change, not just an observation.
 */
export function ReviewPage() {
  const { data: workspace } = useWorkspace();
  const ws = workspace?.id ?? null;
  const today = todayIso();
  const [start, setStart] = useState(() => weekStart(today));
  const end = addDays(start, 6);

  const { areas, isError, error } = useLifeAreas(ws);
  const { data: reviews } = useReviews(ws, "week");
  const existing = reviews?.find((r) => r.period_start === start) ?? null;

  if (isError && isLifeSchemaMissing(error)) {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader icon={ClipboardCheck} title="Weekly review" />
        <LifeSchemaNotice />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        icon={ClipboardCheck}
        title="Weekly review"
        description="Twenty minutes, once a week. Look at what happened, score each area, decide one change."
        actions={
          <div className="flex items-center gap-1 rounded-lg bg-elevated p-1 shadow-card">
            <Button size="icon" variant="ghost" className="size-7" aria-label="Previous week" onClick={() => setStart(addDays(start, -7))}>
              <ChevronLeft className="size-4" strokeWidth={1.5} />
            </Button>
            <span className="min-w-28 text-center text-xs font-medium tabular-nums">{formatWeekRange(start)}</span>
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label="Next week"
              disabled={start >= weekStart(today)}
              onClick={() => setStart(addDays(start, 7))}
            >
              <ChevronRight className="size-4" strokeWidth={1.5} />
            </Button>
          </div>
        }
      />

      <WeekFacts workspaceId={ws} start={start} end={end} today={today} />

      {/* Keyed by week + saved state so the form starts from what's stored. */}
      <ReviewForm
        key={`${start}-${existing?.updated_at ?? "new"}`}
        workspaceId={ws}
        start={start}
        areas={areas}
        existing={existing}
        previous={reviews?.find((r) => r.period_start === addDays(start, -7)) ?? null}
      />

      {reviews && reviews.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-faint">Past reviews</h2>
          <ul className="space-y-1">
            {reviews.map((r) => {
              const scores = Object.values(r.area_scores ?? {}).map((s) => s.score).filter(Boolean);
              const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "–";
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setStart(r.period_start)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-hover",
                      r.period_start === start && "bg-surface-hover"
                    )}
                  >
                    <span>{formatWeekRange(r.period_start)}</span>
                    <span className="min-w-0 flex-1 truncate text-xs text-faint">{r.answers?.change}</span>
                    <span className="text-xs tabular-nums text-secondary">avg {avg}</span>
                    {r.completed_at ? null : <span className="text-[10px] text-warning">draft</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function WeekFacts({ workspaceId, start, end, today }: { workspaceId: string | null; start: string; end: string; today: string }) {
  const { data: tasks } = useTasks(workspaceId);
  const { data: habits } = useHabits(workspaceId);
  const { data: habitEntries } = useHabitEntries(workspaceId, start, end);
  const { data: metrics } = useMetrics(workspaceId);
  const { data: entries } = useMetricEntries(workspaceId, start, end);

  const s = useMemo(
    () =>
      summarizeWeek({
        start,
        end,
        today,
        tasks: tasks ?? [],
        habits: habits ?? [],
        habitEntries: habitEntries ?? [],
        metrics: metrics ?? [],
        entries: (entries ?? []).map((e) => ({ ...e, value: Number(e.value) })),
      }),
    [start, end, today, tasks, habits, habitEntries, metrics, entries]
  );

  const facts: { label: string; value: string }[] = [
    { label: "Tasks done", value: String(s.completed) },
    { label: "Overdue now", value: String(s.overdue) },
    { label: "Habits kept", value: s.habitRate === null ? "–" : `${Math.round(s.habitRate * 100)}%` },
    { label: "Check-ins", value: `${s.checkinDays}/7` },
    { label: "Avg mood", value: s.averages.mood !== undefined ? `${s.averages.mood}/9` : "–" },
    { label: "Avg sleep", value: s.averages.sleep !== undefined ? `${s.averages.sleep}h` : "–" },
    { label: "Exercise", value: s.totals.exercise !== undefined ? `${Math.round(s.totals.exercise)} min` : "–" },
    { label: "Avg energy", value: s.averages.energy !== undefined ? `${s.averages.energy}/9` : "–" },
  ];

  return (
    <section className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="This week in numbers">
      {facts.map((f) => (
        <div key={f.label} className="rounded-xl bg-elevated px-4 py-3 shadow-card">
          <p className="text-xl font-semibold tabular-nums">{f.value}</p>
          <p className="text-[11px] text-faint">{f.label}</p>
        </div>
      ))}
    </section>
  );
}

function ReviewForm({
  workspaceId,
  start,
  areas,
  existing,
  previous,
}: {
  workspaceId: string | null;
  start: string;
  areas: { id: string; name: string; icon: string; color: string | null }[];
  existing: Review | null;
  previous: Review | null;
}) {
  const save = useSaveReview(workspaceId);
  const { data: items } = useAreaItems(workspaceId);
  const [scores, setScores] = useState<Review["area_scores"]>(existing?.area_scores ?? {});
  const [answers, setAnswers] = useState<Review["answers"]>(existing?.answers ?? {});

  const openByArea = (id: string) => (items?.tasks ?? []).filter((t) => t.area_id === id && t.status !== "done").length;

  const submit = async (complete: boolean) => {
    try {
      await save.mutateAsync({ period: "week", period_start: start, area_scores: scores, answers, complete });
      toast.success(complete ? "Review done. See you next week." : "Draft saved");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const setScore = (id: string, score: number) =>
    setScores((s) => ({ ...s, [id]: { ...s[id], score: s[id]?.score === score ? 0 : score } }));

  return (
    <>
      <section className="rounded-xl bg-elevated p-4 shadow-card">
        <h2 className="mb-1 text-sm font-medium">How did each area go?</h2>
        <p className="mb-4 text-xs text-faint">A gut score, 1 to 10. The trend matters more than any one week.</p>
        <ul className="space-y-4">
          {areas.map((a) => {
            const current = scores[a.id]?.score ?? 0;
            const last = previous?.area_scores?.[a.id]?.score;
            return (
              <li key={a.id} className="grid gap-2 sm:grid-cols-[14rem_1fr] sm:items-center">
                <div className="flex min-w-0 items-center gap-2 whitespace-nowrap">
                  <AreaIcon icon={a.icon} color={a.color} size="sm" />
                  <span className="text-sm">{a.name}</span>
                  {last ? <span className="text-[10px] text-faint">was {last}</span> : null}
                  {openByArea(a.id) > 0 ? <span className="text-[10px] text-faint">· {openByArea(a.id)} open</span> : null}
                </div>
                <div className="space-y-1.5">
                  <div className="flex gap-1" role="radiogroup" aria-label={`${a.name} score`}>
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={current === n}
                        onClick={() => setScore(a.id, n)}
                        className={cn(
                          "h-7 min-w-0 flex-1 rounded-md text-[11px] tabular-nums transition-colors",
                          n <= current ? "text-white" : "bg-foreground/[0.06] text-faint hover:bg-foreground/10 hover:text-foreground"
                        )}
                        style={n <= current ? { backgroundColor: a.color ?? "var(--accent)" } : undefined}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  {current > 0 ? (
                    <Input
                      value={scores[a.id]?.note ?? ""}
                      onChange={(e) => setScores((s) => ({ ...s, [a.id]: { ...s[a.id], score: current, note: e.target.value } }))}
                      placeholder="One line on why (optional)"
                      className="h-8 text-xs"
                      aria-label={`${a.name} note`}
                    />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-4 grid gap-4 md:grid-cols-3">
        {(
          [
            ["went_well", "What went well?", "Wins, however small"],
            ["didnt", "What didn't?", "What kept slipping, and why"],
            ["change", "One change for next week", "Move, drop or protect something"],
          ] as const
        ).map(([key, label, hint]) => (
          <label key={key} className="rounded-xl bg-elevated p-4 shadow-card">
            <span className="flex items-center gap-1.5 text-sm font-medium">
              {key === "change" ? <Sparkles className="size-3.5 text-accent" strokeWidth={1.5} /> : null}
              {label}
            </span>
            <Textarea
              value={answers[key] ?? ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [key]: e.target.value }))}
              placeholder={hint}
              className="mt-2 min-h-24 text-sm"
            />
          </label>
        ))}
      </section>

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={() => void submit(false)} disabled={save.isPending}>
          <Save className="size-3.5" strokeWidth={1.5} />
          Save draft
        </Button>
        <Button onClick={() => void submit(true)} disabled={save.isPending}>
          {existing?.completed_at ? "Update review" : "Complete review"}
        </Button>
      </div>
    </>
  );
}
