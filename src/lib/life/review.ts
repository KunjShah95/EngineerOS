/**
 * Facts for a weekly review, computed from what the week left behind.
 * Pure so it can be tested and reused by the Claude connector.
 */

export interface WeekInput {
  start: string; // Monday, YYYY-MM-DD
  end: string; // Sunday
  today: string;
  tasks: { status: string; due_date: string | null; completed_at: string | null; area_id?: string | null }[];
  habits: { id: string; area_id?: string | null }[];
  habitEntries: { habit_id: string; date: string; completed: boolean }[];
  metrics: { id: string; key: string }[];
  entries: { metric_id: string; date: string; value: number }[];
}

export interface WeekSummary {
  completed: number;
  overdue: number;
  habitRate: number | null; // 0-1 over the days elapsed
  averages: Record<string, number>; // per metric key (mean of logged days)
  totals: Record<string, number>; // per metric key (sum)
  checkinDays: number;
  /** Areas with completed tasks or habit check-offs this week. */
  activeAreas: string[];
}

const inRange = (d: string, a: string, b: string) => d >= a && d <= b;

export function summarizeWeek(w: WeekInput): WeekSummary {
  const lastDay = w.today < w.end ? w.today : w.end;
  const daysElapsed = Math.max(
    1,
    Math.round((Date.parse(lastDay) - Date.parse(w.start)) / 86_400_000) + 1
  );

  const doneThisWeek = w.tasks.filter(
    (t) => t.status === "done" && t.completed_at && inRange(t.completed_at.slice(0, 10), w.start, w.end)
  );
  const overdue = w.tasks.filter((t) => t.status !== "done" && t.due_date && t.due_date < w.today).length;

  const habitIds = new Set(w.habits.map((h) => h.id));
  const checks = w.habitEntries.filter(
    (e) => e.completed && habitIds.has(e.habit_id) && inRange(e.date, w.start, lastDay)
  );
  const habitRate = w.habits.length === 0 ? null : Math.min(1, checks.length / (w.habits.length * daysElapsed));

  const keyOf = new Map(w.metrics.map((m) => [m.id, m.key]));
  const sums: Record<string, number> = {};
  const counts: Record<string, number> = {};
  const days = new Set<string>();
  for (const e of w.entries) {
    if (!inRange(e.date, w.start, w.end)) continue;
    const key = keyOf.get(e.metric_id);
    if (!key) continue;
    sums[key] = (sums[key] ?? 0) + Number(e.value);
    counts[key] = (counts[key] ?? 0) + 1;
    days.add(e.date);
  }
  const averages: Record<string, number> = {};
  for (const k of Object.keys(sums)) averages[k] = Math.round((sums[k] / counts[k]) * 10) / 10;

  const active = new Set<string>();
  for (const t of doneThisWeek) if (t.area_id) active.add(t.area_id);
  const habitArea = new Map(w.habits.map((h) => [h.id, h.area_id ?? null]));
  for (const c of checks) {
    const a = habitArea.get(c.habit_id);
    if (a) active.add(a);
  }

  return {
    completed: doneThisWeek.length,
    overdue,
    habitRate,
    averages,
    totals: sums,
    checkinDays: days.size,
    activeAreas: [...active],
  };
}
