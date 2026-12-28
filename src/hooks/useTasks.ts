import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import {
  DependencyCycleError,
  wouldCreateDependencyCycle,
  type DependencyEdge,
} from "@/lib/task-dependencies";
import type {
  Tag,
  Task,
  TaskActivityRow,
  TaskComment,
  TaskPriority,
  TaskStatus,
  TaskType,
  TaskWithProject,
} from "@/types/database";

export const TASK_STATUSES: TaskStatus[] = ["backlog", "todo", "in_progress", "done"];

export interface TaskFilters {
  projectId?: string | null;
  priority?: TaskPriority | null;
  dueDate?: string | null;
}

export function tasksQueryKey(workspaceId: string | null, filters?: TaskFilters | null) {
  return ["tasks", workspaceId ?? "", filters ?? null] as const;
}

const taskSelect = "*, project:projects(id, name, color), task_tags(tag:tags(id, name, color))";

export async function fetchTasks(
  workspaceId: string,
  filters?: TaskFilters | null
): Promise<TaskWithProject[]> {
  const supabase = createClient();
  let query = supabase
    .from("tasks")
    .select(taskSelect)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null);

  if (filters?.projectId) query = query.eq("project_id", filters.projectId);
  if (filters?.priority && filters.priority !== "none") {
    query = query.eq("priority", filters.priority);
  }
  if (filters?.dueDate) query = query.eq("due_date", filters.dueDate);

  const { data, error } = await query.order("position", { ascending: true });

  if (error) throw error;
  return (data ?? []) as TaskWithProject[];
}

export function useTasks(workspaceId: string | null, filters?: TaskFilters | null) {
  return useQuery({
    queryKey: tasksQueryKey(workspaceId, filters),
    queryFn: () => fetchTasks(workspaceId!, filters),
    enabled: Boolean(workspaceId),
  });
}

export async function fetchTask(taskId: string): Promise<TaskWithProject | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(taskSelect)
    .eq("id", taskId)
    .maybeSingle();

  if (error) throw error;
  return data as TaskWithProject | null;
}

export function useTask(taskId: string | null) {
  return useQuery({
    queryKey: ["task", taskId ?? ""],
    queryFn: () => fetchTask(taskId!),
    enabled: Boolean(taskId),
  });
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string | null;
  due_date?: string | null;
  /** Local "HH:MM" start on the due date (null = untimed → all-day strip). */
  due_time?: string | null;
  /** Scheduled block length in minutes when due_time is set (default 60). */
  duration_minutes?: number | null;
  estimate?: number | null;
  position?: number;
  /** GitHub issue URL this task was imported from. */
  source_url?: string | null;
  type?: TaskType;
  /** Workspace member to assign; must be a member (enforced in the database). */
  assignee_id?: string | null;
  /** Life area the task belongs to. */
  area_id?: string | null;
}

/** Columns added by the task-assignment migration; dropped on older schemas. */
const ASSIGNMENT_COLUMNS = ["type", "assignee_id", "area_id"] as const;

/** PostgREST "column not found in schema cache" — the migration isn't applied yet. */
function isMissingColumn(error: { code?: string; message?: string } | null): boolean {
  return Boolean(error && (error.code === "PGRST204" || error.code === "42703"));
}

/** Shown when type/assignee can't be saved because the database is behind the app. */
export const ASSIGNMENT_MIGRATION_HINT =
  "Your database is missing the task assignment migration. Run `supabase db push` (migration 20261216000001_task_assignment) and reload.";

/** A readable message for a failed task write. */
export function describeTaskError(error: unknown): string {
  const e = error as { code?: string; message?: string } | null;
  if (isMissingColumn(e)) return ASSIGNMENT_MIGRATION_HINT;
  if (e?.message?.includes("assignee is not a member")) {
    return "That person isn't a member of this workspace.";
  }
  return e?.message || "Couldn't save the change.";
}

export function useCreateTask(workspaceId: string | null, filters?: TaskFilters | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      const supabase = createClient();

      // New tasks append to the end of their status column.
      const { count } = await supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .eq("status", input.status ?? "backlog")
        .is("deleted_at", null);

      const row: Record<string, unknown> = {
        workspace_id: workspaceId,
        title: input.title,
        description: input.description ?? null,
        status: input.status ?? "backlog",
        priority: input.priority ?? "none",
        project_id: input.project_id ?? null,
        due_date: input.due_date ?? null,
        due_time: input.due_time ?? null,
        // duration_minutes omitted: the column default (60) applies, so a
        // newly timed task renders as a 1h block until resized.
        estimate: input.estimate ?? null,
        position: count ?? 0,
        source_url: input.source_url ?? null,
      };
      if (input.type) row.type = input.type;
      if (input.assignee_id) row.assignee_id = input.assignee_id;
      if (input.area_id) row.area_id = input.area_id;

      let { data, error } = await supabase.from("tasks").insert(row).select().single();

      // A deployment that hasn't applied the assignment migration still gets
      // its task; it just loses the type and assignee.
      let assignmentSkipped = false;
      if (isMissingColumn(error) && ASSIGNMENT_COLUMNS.some((c) => c in row)) {
        for (const c of ASSIGNMENT_COLUMNS) delete row[c];
        assignmentSkipped = true;
        ({ data, error } = await supabase.from("tasks").insert(row).select().single());
      }

      if (error) throw error;
      return { ...(data as Task), assignmentSkipped };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tasksQueryKey(workspaceId, filters) });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export type TaskPatch = Partial<
  Pick<
    Task,
    "title" | "description" | "project_id" | "priority" | "due_date" | "due_time" | "duration_minutes" | "estimate" | "status" | "subtasks" | "time_spent" | "type" | "assignee_id" | "area_id"
  >
>;

export function useUpdateTask(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: TaskPatch }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tasks")
        .update(patch)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Task;
    },
    // Show the change at once in the open detail panel; roll back if it fails,
    // so a refused write is visible instead of a select that silently snaps back.
    onMutate: async ({ id, patch }) => {
      const key = ["task", id];
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<TaskWithProject | null>(key);
      if (previous) queryClient.setQueryData(key, { ...previous, ...patch });
      return { previous };
    },
    onError: (_error, { id }, context) => {
      if (context?.previous) queryClient.setQueryData(["task", id], context.previous);
    },
    onSettled: (_data, _error, variables) => {
      // Keep the open TaskDetailPanel (keyed on ["task", id]) in sync with edits.
      queryClient.invalidateQueries({ queryKey: ["task", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

/**
 * Kanban drag: move one task into a status column at a position, and persist
 * the full new ordering for both affected columns. Returns the updated rows.
 */
export interface ReorderInput {
  taskId: string;
  newStatus: TaskStatus;
  /** Complete ordered id list for the destination column after the move. */
  orderedIds: string[];
  /** Complete ordered id list for the previous column (or null if same). */
  previousOrderedIds: string[] | null;
}

export function useReorderTasks(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ taskId, newStatus, orderedIds, previousOrderedIds }: ReorderInput) => {
      const supabase = createClient();
      const updates: PromiseLike<unknown>[] = [];

      const setStatus =
        previousOrderedIds === null || !previousOrderedIds.includes(taskId)
          ? supabase
              .from("tasks")
              .update({ status: newStatus })
              .eq("id", taskId)
          : Promise.resolve();

      updates.push(setStatus);

      orderedIds.forEach((id, index) => {
        updates.push(
          supabase
            .from("tasks")
            .update({ status: newStatus, position: index })
            .eq("id", id)
        );
      });

      if (previousOrderedIds && previousOrderedIds.length > 0) {
        previousOrderedIds.forEach((id, index) => {
          updates.push(
            supabase
              .from("tasks")
              .update({ position: index })
              .eq("id", id)
          );
        });
      }

      const results = await Promise.all(updates);
      const firstError = results.find((r) => (r as { error?: unknown }).error);
      if (firstError) throw (firstError as { error: Error }).error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

/** Soft-delete a task. */
export function useDeleteTask(workspaceId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("tasks")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);

      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

// ---------------------------------------------------------------------------
// Task ⇄ notes (linked notes)
// ---------------------------------------------------------------------------

export interface LinkedNote {
  task_id: string;
  note_id: string;
  note: { id: string; title: string; project_id: string | null };
}

export async function fetchTaskLinkedNotes(taskId: string): Promise<LinkedNote[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("task_notes")
    .select("task_id, note_id, note:notes(id, title, project_id)")
    .eq("task_id", taskId);

  if (error) throw error;
  return (data ?? []) as unknown as LinkedNote[];
}

export function useTaskLinkedNotes(taskId: string | null) {
  return useQuery({
    queryKey: ["task_notes", taskId ?? ""],
    queryFn: () => fetchTaskLinkedNotes(taskId!),
    enabled: Boolean(taskId),
  });
}

export function useLinkNoteToTask(taskId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (noteId: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("task_notes")
        .insert({ task_id: taskId, note_id: noteId });

      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["task_notes", taskId ?? ""] });
    },
  });
}

export function useUnlinkNoteFromTask(taskId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (noteId: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("task_notes")
        .delete()
        .eq("task_id", taskId)
        .eq("note_id", noteId);

      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["task_notes", taskId ?? ""] });
    },
  });
}

// ---------------------------------------------------------------------------
// Task comments
// ---------------------------------------------------------------------------

export function useTaskComments(taskId: string | null) {
  return useQuery({
    queryKey: ["task_comments", taskId ?? ""],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("task_comments")
        .select("*")
        .eq("task_id", taskId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as TaskComment[];
    },
    enabled: Boolean(taskId),
  });
}

export function useCreateTaskComment(taskId: string | null, workspaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("task_comments")
        .insert({ task_id: taskId, workspace_id: workspaceId, body })
        .select()
        .single();
      if (error) throw error;
      return data as TaskComment;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["task_comments", taskId ?? ""] });
    },
  });
}

export function useDeleteTaskComment(taskId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (commentId: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("task_comments")
        .delete()
        .eq("id", commentId);
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["task_comments", taskId ?? ""] });
    },
  });
}

// ---------------------------------------------------------------------------
// Task tags (task_tags junction)
// ---------------------------------------------------------------------------

export interface LinkedTaskTag {
  task_id: string;
  tag_id: string;
  tag: Tag;
}

export function useTaskTags(taskId: string | null) {
  return useQuery({
    queryKey: ["task_tags", taskId ?? ""],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("task_tags")
        .select("task_id, tag_id, tag:tags(*)")
        .eq("task_id", taskId!);
      if (error) throw error;
      return (data ?? []) as LinkedTaskTag[];
    },
    enabled: Boolean(taskId),
  });
}

/** Add tags to a freshly created task (no existing links to replace). */
export async function addTaskTags(taskId: string, tagIds: string[]): Promise<void> {
  if (tagIds.length === 0) return;
  const supabase = createClient();
  const { error } = await supabase
    .from("task_tags")
    .insert(tagIds.map((tag_id) => ({ task_id: taskId, tag_id })));
  if (error) throw error;
}

export function useSetTaskTags(taskId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (tagIds: string[]) => {
      const supabase = createClient();
      const { error: delError } = await supabase
        .from("task_tags")
        .delete()
        .eq("task_id", taskId);
      if (delError) throw delError;
      if (tagIds.length > 0) {
        const { error: insError } = await supabase
          .from("task_tags")
          .insert(tagIds.map((tag_id) => ({ task_id: taskId, tag_id })));
        if (insError) throw insError;
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["task_tags", taskId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      // Cards show labels, embedded in the task list.
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

// ---------------------------------------------------------------------------
// Task dependencies (task_id depends on depends_on_task_id)
// ---------------------------------------------------------------------------

export interface TaskDependencies {
  /** Tasks this task depends on (prerequisites — block this task). */
  dependsOn: TaskWithProject[];
  /** Tasks that depend on this one (successors — blocked by this task). */
  blocking: TaskWithProject[];
}

export async function fetchTaskDependencies(taskId: string): Promise<TaskDependencies> {
  const supabase = createClient();
  const depsRes = await supabase
    .from("task_dependencies")
    .select("depends_on_task_id")
    .eq("task_id", taskId);
  const blockersRes = await supabase
    .from("task_dependencies")
    .select("task_id")
    .eq("depends_on_task_id", taskId);
  if (depsRes.error) throw depsRes.error;
  if (blockersRes.error) throw blockersRes.error;

  const deps = (depsRes.data ?? []) as { depends_on_task_id: string }[];
  const blockers = (blockersRes.data ?? []) as { task_id: string }[];

  const ids = [...new Set([...deps.map((d) => d.depends_on_task_id), ...blockers.map((b) => b.task_id)])];

  const tasks: TaskWithProject[] = [];
  if (ids.length > 0) {
    const { data, error } = await supabase
      .from("tasks")
      .select(taskSelect)
      .in("id", ids)
      .is("deleted_at", null);
    if (error) throw error;
    tasks.push(...((data ?? []) as TaskWithProject[]));
  }

  const byId = new Map(tasks.map((t) => [t.id, t]));
  return {
    dependsOn: deps
      .map((d) => byId.get(d.depends_on_task_id))
      .filter((t): t is TaskWithProject => Boolean(t)),
    blocking: blockers
      .map((b) => byId.get(b.task_id))
      .filter((t): t is TaskWithProject => Boolean(t)),
  };
}

export function useTaskDependencies(taskId: string | null) {
  return useQuery({
    queryKey: ["task_dependencies", taskId ?? ""],
    queryFn: () => fetchTaskDependencies(taskId!),
    enabled: Boolean(taskId),
  });
}

/**
 * Every dependency edge visible to the current user. No workspace filter is
 * needed — the RLS policy on task_dependencies already scopes reads to edges
 * whose task belongs to one of the user's workspaces (a single workspace in
 * this app), which is exactly the graph we must check for cycles.
 */
export async function fetchTaskDependencyGraph(): Promise<DependencyEdge[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("task_dependencies")
    .select("task_id, depends_on_task_id");
  if (error) throw error;
  return (data ?? []) as DependencyEdge[];
}

export function useTaskDependencyGraph(workspaceId: string | null) {
  return useQuery({
    queryKey: ["task_dependencies_graph", workspaceId ?? ""],
    queryFn: () => fetchTaskDependencyGraph(),
    enabled: Boolean(workspaceId),
  });
}

export function useAddTaskDependency(taskId: string | null, workspaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dependsOnTaskId: string) => {
      const supabase = createClient();
      // Cycle guard: adding taskId → dependsOnTaskId creates a loop exactly
      // when dependsOnTaskId already reaches taskId transitively.
      const graph = await fetchTaskDependencyGraph();
      if (wouldCreateDependencyCycle(graph, taskId!, dependsOnTaskId)) {
        throw new DependencyCycleError();
      }
      const { error } = await supabase
        .from("task_dependencies")
        .insert({ task_id: taskId, depends_on_task_id: dependsOnTaskId });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["task_dependencies", taskId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["task_activity", taskId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["task_blocked", workspaceId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["task_dependencies_graph", workspaceId ?? ""] });
    },
  });
}

export function useRemoveTaskDependency(taskId: string | null, workspaceId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dependsOnTaskId: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("task_dependencies")
        .delete()
        .eq("task_id", taskId)
        .eq("depends_on_task_id", dependsOnTaskId);
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["task_dependencies", taskId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["task_activity", taskId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["task_blocked", workspaceId ?? ""] });
      queryClient.invalidateQueries({ queryKey: ["task_dependencies_graph", workspaceId ?? ""] });
    },
  });
}

// ---------------------------------------------------------------------------
// Task activity history (append-only, written by DB triggers)
// ---------------------------------------------------------------------------

export function useTaskActivity(taskId: string | null) {
  return useQuery({
    queryKey: ["task_activity", taskId ?? ""],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("task_activity")
        .select("*")
        .eq("task_id", taskId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as TaskActivityRow[];
    },
    enabled: Boolean(taskId),
  });
}

// ---------------------------------------------------------------------------
// Blocked indicators (for the kanban board + lists)
// ---------------------------------------------------------------------------

/** Ids of tasks that have at least one open dependency. */
export async function fetchBlockedTaskIds(workspaceId: string): Promise<Set<string>> {
  const supabase = createClient();
  // Dependencies pointing at tasks still open (not done).
  const { data, error } = await supabase
    .from("task_dependencies")
    .select("task_id, depends_on:depends_on_task_id!inner(workspace_id, status)")
    .eq("depends_on.workspace_id", workspaceId)
    .neq("depends_on.status", "done");
  if (error) throw error;
  return new Set(((data ?? []) as { task_id: string }[]).map((d) => d.task_id));
}

export function useBlockedTaskIds(workspaceId: string | null) {
  return useQuery({
    queryKey: ["task_blocked", workspaceId ?? ""],
    queryFn: () => fetchBlockedTaskIds(workspaceId!),
    enabled: Boolean(workspaceId),
  });
}

/** Activity for every task in a project (Sprint 4 — project Activity tab). */
export interface ProjectActivityRow extends TaskActivityRow {
  task: { id: string; title: string };
}

export function useProjectActivity(workspaceId: string | null, projectId: string | null) {
  return useQuery({
    queryKey: ["project_activity", workspaceId ?? "", projectId ?? ""],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("task_activity")
        .select("*, task:tasks!inner(id, title)")
        .eq("task.project_id", projectId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as ProjectActivityRow[];
    },
    enabled: Boolean(workspaceId) && Boolean(projectId),
  });
}
