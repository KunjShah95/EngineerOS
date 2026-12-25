import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import type { LifeArea, Metric, MetricEntry, Review, ReviewPeriod } from "@/types/database";

/**
 * Life OS data: areas, check-in metrics and reviews.
 *
 * All three tables come from migration 20261225000001_life_os. When it isn't
 * applied yet the queries fail with a "relation does not exist" error, which
 * the pages turn into one clear "apply the migration" notice via
 * `isLifeSchemaMissing`.
 */

export function isLifeSchemaMissing(error: unknown): boolean {
  const e = error as { code?: string; message?: string } | null;
  return Boolean(
    e &&
      (e.code === "42P01" ||
        e.code === "PGRST205" ||
        e.code === "PGRST202" ||
        /does not exist|schema cache/i.test(e.message ?? ""))
  );
}

export const lifeKeys = {
  areas: (ws: string | null) => ["life_areas", ws ?? ""] as const,
  metrics: (ws: string | null) => ["metrics", ws ?? ""] as const,
  entries: (ws: string | null, from: string, to: string) => ["metric_entries", ws ?? "", from, to] as const,
  reviews: (ws: string | null, period: ReviewPeriod) => ["reviews", ws ?? "", period] as const,
};

/** Seed default areas + metrics once per workspace per session. */
const seeded = new Set<string>();

async function seedDefaults(workspaceId: string) {
  if (seeded.has(workspaceId)) return;
  seeded.add(workspaceId);
  const { error } = await createClient().rpc("seed_life_defaults", { ws: workspaceId });
  if (error) seeded.delete(workspaceId);
}

function useSeedOnEmpty(workspaceId: string | null, empty: boolean, keys: readonly unknown[][]) {
  const qc = useQueryClient();
  const tried = useRef(false);
  useEffect(() => {
    if (!workspaceId || !empty || tried.current) return;
    tried.current = true;
    void seedDefaults(workspaceId).then(() => {
      for (const key of keys) void qc.invalidateQueries({ queryKey: key });
    });
  }, [workspaceId, empty, keys, qc]);
}

// ---------------------------------------------------------------------------
// Areas
// ---------------------------------------------------------------------------

export function useLifeAreas(workspaceId: string | null, { includeArchived = false } = {}) {
  const query = useQuery({
    queryKey: lifeKeys.areas(workspaceId),
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("life_areas")
        .select("*")
        .eq("workspace_id", workspaceId!)
        .order("position", { ascending: true });
      if (error) throw error;
      return (data ?? []) as LifeArea[];
    },
    enabled: Boolean(workspaceId),
    retry: false,
  });
  useSeedOnEmpty(workspaceId, query.isSuccess && query.data.length === 0, [
    [...lifeKeys.areas(workspaceId)],
    [...lifeKeys.metrics(workspaceId)],
  ]);
  const areas = (query.data ?? []).filter((a) => includeArchived || !a.archived_at);
  return { ...query, areas };
}

export function useSaveArea(workspaceId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<LifeArea> & { name?: string }) => {
      const db = createClient();
      if (input.id) {
        const { id, ...patch } = input;
        const { error } = await db
          .from("life_areas")
          .update({ ...patch, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        return;
      }
      const { error } = await db.from("life_areas").insert({
        workspace_id: workspaceId,
        name: input.name,
        icon: input.icon ?? "circle",
        color: input.color ?? null,
        description: input.description ?? null,
        position: input.position ?? 99,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: lifeKeys.areas(workspaceId) }),
  });
}

export type AreaTable = "projects" | "goals" | "habits" | "tasks" | "notes";

/** Move any item into (or out of) an area. */
export function useSetItemArea(workspaceId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ table, id, areaId }: { table: AreaTable; id: string; areaId: string | null }) => {
      const { error } = await createClient().from(table).update({ area_id: areaId }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, { table, id }) => {
      void qc.invalidateQueries({ queryKey: [table] });
      void qc.invalidateQueries({ queryKey: ["task", id] });
      void qc.invalidateQueries({ queryKey: ["area_items", workspaceId ?? ""] });
    },
  });
}

export interface AreaItems {
  projects: { id: string; name: string; status: string; area_id: string | null }[];
  goals: { id: string; title: string; status: string; current_value: number; target_value: number | null; area_id: string | null }[];
  habits: { id: string; name: string; area_id: string | null }[];
  tasks: { id: string; title: string; status: string; due_date: string | null; area_id: string | null }[];
  notes: { id: string; title: string; updated_at: string; area_id: string | null }[];
}

/** Everything that has an area, in one round of queries, for the Areas pages. */
export function useAreaItems(workspaceId: string | null) {
  return useQuery({
    queryKey: ["area_items", workspaceId ?? ""],
    queryFn: async (): Promise<AreaItems> => {
      const db = createClient();
      const ws = workspaceId!;
      const [projects, goals, habits, tasks, notes] = await Promise.all([
        db.from("projects").select("id, name, status, area_id").eq("workspace_id", ws).is("deleted_at", null).not("area_id", "is", null),
        db.from("goals").select("id, title, status, current_value, target_value, area_id").eq("workspace_id", ws).not("area_id", "is", null),
        db.from("habits").select("id, name, area_id").eq("workspace_id", ws).is("deleted_at", null).not("area_id", "is", null),
        db.from("tasks").select("id, title, status, due_date, area_id").eq("workspace_id", ws).is("deleted_at", null).not("area_id", "is", null).order("updated_at", { ascending: false }).limit(500),
        db.from("notes").select("id, title, updated_at, area_id").eq("workspace_id", ws).is("deleted_at", null).not("area_id", "is", null).order("updated_at", { ascending: false }).limit(300),
      ]);
      for (const r of [projects, goals, habits, tasks, notes]) if (r.error) throw r.error;
      return {
        projects: (projects.data ?? []) as AreaItems["projects"],
        goals: (goals.data ?? []) as AreaItems["goals"],
        habits: (habits.data ?? []) as AreaItems["habits"],
        tasks: (tasks.data ?? []) as AreaItems["tasks"],
        notes: (notes.data ?? []) as AreaItems["notes"],
      };
    },
    enabled: Boolean(workspaceId),
    retry: false,
  });
}

// ---------------------------------------------------------------------------
// Metrics (daily check-in)
// ---------------------------------------------------------------------------

export function useMetrics(workspaceId: string | null) {
  const query = useQuery({
    queryKey: lifeKeys.metrics(workspaceId),
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("metrics")
        .select("*")
        .eq("workspace_id", workspaceId!)
        .is("archived_at", null)
        .order("position", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Metric[];
    },
    enabled: Boolean(workspaceId),
    retry: false,
  });
  useSeedOnEmpty(workspaceId, query.isSuccess && query.data.length === 0, [
    [...lifeKeys.metrics(workspaceId)],
    [...lifeKeys.areas(workspaceId)],
  ]);
  return query;
}

export function useMetricEntries(workspaceId: string | null, from: string, to: string) {
  return useQuery({
    queryKey: lifeKeys.entries(workspaceId, from, to),
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("metric_entries")
        .select("*")
        .eq("workspace_id", workspaceId!)
        .gte("date", from)
        .lte("date", to);
      if (error) throw error;
      return (data ?? []) as MetricEntry[];
    },
    enabled: Boolean(workspaceId),
    retry: false,
  });
}

/** Write one day's values. `null` clears a metric for that day. */
export function useLogMetrics(workspaceId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ date, values }: { date: string; values: Record<string, number | null> }) => {
      const db = createClient();
      const upserts = Object.entries(values)
        .filter(([, v]) => v !== null && Number.isFinite(v))
        .map(([metric_id, value]) => ({
          workspace_id: workspaceId,
          metric_id,
          date,
          value,
          updated_at: new Date().toISOString(),
        }));
      const clears = Object.entries(values)
        .filter(([, v]) => v === null)
        .map(([id]) => id);
      if (upserts.length > 0) {
        const { error } = await db.from("metric_entries").upsert(upserts, { onConflict: "metric_id,date" });
        if (error) throw error;
      }
      if (clears.length > 0) {
        const { error } = await db.from("metric_entries").delete().eq("date", date).in("metric_id", clears);
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["metric_entries", workspaceId ?? ""] }),
  });
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export function useReviews(workspaceId: string | null, period: ReviewPeriod = "week") {
  return useQuery({
    queryKey: lifeKeys.reviews(workspaceId, period),
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("reviews")
        .select("*")
        .eq("workspace_id", workspaceId!)
        .eq("period", period)
        .order("period_start", { ascending: false })
        .limit(26);
      if (error) throw error;
      return (data ?? []) as Review[];
    },
    enabled: Boolean(workspaceId),
    retry: false,
  });
}

export function useSaveReview(workspaceId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Pick<Review, "period" | "period_start" | "area_scores" | "answers"> & { complete?: boolean }) => {
      const { complete, ...rest } = input;
      const { error } = await createClient()
        .from("reviews")
        .upsert(
          {
            workspace_id: workspaceId,
            ...rest,
            completed_at: complete ? new Date().toISOString() : null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "workspace_id,period,period_start" }
        );
      if (error) throw error;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: lifeKeys.reviews(workspaceId, v.period) }),
  });
}

// ---------------------------------------------------------------------------
// Inbox (quick_captures that haven't been processed)
// ---------------------------------------------------------------------------

export function useDeleteCapture(workspaceId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await createClient().from("quick_captures").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["quick_captures", workspaceId ?? ""] }),
  });
}

/** Turn an inbox item into a task or note, optionally in an area. */
export function useProcessCapture(workspaceId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      text,
      into,
      areaId,
      dueDate,
    }: {
      id: string;
      text: string;
      into: "task" | "note";
      areaId: string | null;
      dueDate?: string | null;
    }) => {
      const db = createClient();
      const base: Record<string, unknown> = { workspace_id: workspaceId };
      if (areaId) base.area_id = areaId;
      const { data, error } =
        into === "task"
          ? await db
              .from("tasks")
              .insert({ ...base, title: text.slice(0, 300), status: "todo", position: 0, due_date: dueDate ?? null })
              .select("id")
              .single()
          : await db
              .from("notes")
              .insert({ ...base, title: text.length > 80 ? `${text.slice(0, 80)}…` : text, body_markdown: text.length > 80 ? text : "" })
              .select("id")
              .single();
      if (error) throw error;
      const { error: stampError } = await db
        .from("quick_captures")
        .update({ triaged_into: into, triaged_id: (data as { id: string }).id })
        .eq("id", id);
      if (stampError) throw stampError;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["quick_captures", workspaceId ?? ""] });
      void qc.invalidateQueries({ queryKey: ["tasks"] });
      void qc.invalidateQueries({ queryKey: ["notes"] });
      void qc.invalidateQueries({ queryKey: ["area_items", workspaceId ?? ""] });
    },
  });
}
