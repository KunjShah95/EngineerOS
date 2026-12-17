import { Bug, CheckSquare, Sparkles, TrendingUp, Wrench, type LucideIcon } from "lucide-react";

import type { TaskPriority, TaskStatus, TaskType } from "@/types/database";

export const TASK_STATUS_META: {
  value: TaskStatus;
  label: string;
  color: string;
}[] = [
  { value: "backlog", label: "Backlog", color: "var(--text-tertiary)" },
  { value: "todo", label: "Todo", color: "var(--info)" },
  { value: "in_progress", label: "In Progress", color: "var(--warning)" },
  { value: "done", label: "Done", color: "var(--success)" },
];

export const PRIORITY_META: { value: TaskPriority; label: string; color: string }[] = [
  { value: "urgent", label: "Urgent", color: "var(--priority-urgent)" },
  { value: "high", label: "High", color: "var(--priority-high)" },
  { value: "medium", label: "Medium", color: "var(--priority-medium)" },
  { value: "low", label: "Low", color: "var(--priority-low)" },
  { value: "none", label: "None", color: "var(--priority-none)" },
];

export function priorityColor(priority: TaskPriority): string {
  return PRIORITY_META.find((p) => p.value === priority)?.color ?? "var(--priority-none)";
}

export const TASK_TYPE_META: { value: TaskType; label: string; icon: LucideIcon; color: string }[] = [
  { value: "task", label: "Task", icon: CheckSquare, color: "var(--info)" },
  { value: "bug", label: "Bug", icon: Bug, color: "var(--danger)" },
  { value: "feature", label: "Feature", icon: Sparkles, color: "var(--accent)" },
  { value: "improvement", label: "Improvement", icon: TrendingUp, color: "var(--success)" },
  { value: "chore", label: "Chore", icon: Wrench, color: "var(--text-tertiary)" },
];

export function taskTypeMeta(type: TaskType | null | undefined) {
  return TASK_TYPE_META.find((t) => t.value === type) ?? TASK_TYPE_META[0];
}

/** "frontend, urgent ,, api" → ["frontend", "urgent", "api"] (deduped, case-insensitive). */
export function parseLabels(input: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input.split(",")) {
    const label = raw.trim().replace(/\s+/g, " ").slice(0, 40);
    const key = label.toLowerCase();
    if (!label || seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}
