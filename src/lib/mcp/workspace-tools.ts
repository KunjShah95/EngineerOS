import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { parseCheckin } from "@/lib/life/checkin-parser";
import { addDays, weekStart } from "@/lib/life/dates";
import { summarizeWeek } from "@/lib/life/review";

/**
 * Tools for the authenticated workspace connector (/api/mcp/workspace).
 *
 * Every query runs through a Supabase client that carries the caller's own
 * OAuth access token, so row-level security decides what is visible and what
 * may change. Nothing here uses the service role. A viewer in a workspace can
 * read through these tools but RLS refuses their writes, as it does in the app.
 */

export interface ToolContext {
  db: SupabaseClient;
  userId: string;
  /** Origin of this deployment, used to link results back into the app. */
  origin: string;
}

export class ToolError extends Error {}

interface WorkspaceTool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: {
    readOnlyHint: boolean;
    destructiveHint: boolean;
    idempotentHint: boolean;
    openWorldHint: boolean;
  };
  run: (ctx: ToolContext, args: unknown) => Promise<unknown>;
}

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const CREATE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const UPDATE = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

const TASK_STATUS = ["backlog", "todo", "in_progress", "done"] as const;
const TASK_PRIORITY = ["none", "low", "medium", "high", "urgent"] as const;

const uuid = z.string().uuid();
const optionalWorkspace = { workspace_id: uuid.optional() };
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");

const workspaceProp = {
  type: "string",
  format: "uuid",
  description: "Workspace to use. Optional: defaults to your first workspace. Get ids from list_workspaces.",
};

/**
 * PostgREST `or=(...)` filters are a small grammar of their own: commas, dots
 * and parentheses are syntax. Keep only characters that can't change the
 * filter's meaning, then wrap in wildcards for an ILIKE match.
 */
export function toIlikePattern(query: string): string {
  const cleaned = query
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s\-_'#/]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  if (!cleaned) throw new ToolError("Search query is empty after removing punctuation. Use words.");
  return `%${cleaned}%`;
}

function snippet(text: string | null | undefined, max = 280): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function check<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new ToolError(`Could not ${what}: ${res.error.message}`);
  return res.data as T;
}

async function listWorkspaces(ctx: ToolContext) {
  const res = await ctx.db
    .from("workspaces")
    .select("id, name, owner_id, created_at")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  const rows = check(res, "list workspaces") as { id: string; name: string; owner_id: string }[];
  return rows.map((w) => ({ id: w.id, name: w.name, owned_by_you: w.owner_id === ctx.userId }));
}

/** Resolve the workspace a call should use, and prove the caller can see it. */
async function resolveWorkspace(ctx: ToolContext, requested?: string): Promise<string> {
  const all = await listWorkspaces(ctx);
  if (all.length === 0) throw new ToolError("You have no workspace yet. Open EngineerOS once to create one.");
  if (!requested) return (all.find((w) => w.owned_by_you) ?? all[0]).id;
  if (!all.some((w) => w.id === requested)) {
    throw new ToolError("That workspace doesn't exist or you aren't a member. Call list_workspaces.");
  }
  return requested;
}

const links = (origin: string) => ({
  note: (id: string) => `${origin}/notes/${id}`,
  task: (id: string) => `${origin}/tasks?task=${id}`,
  project: (id: string) => `${origin}/projects/${id}`,
});

export const WORKSPACE_TOOLS: WorkspaceTool[] = [
  {
    name: "list_workspaces",
    title: "List workspaces",
    description:
      "List the EngineerOS workspaces you belong to. Most people have one. Other tools default to your own workspace, so call this only when you need a different one.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: READ,
    run: async (ctx) => ({ workspaces: await listWorkspaces(ctx) }),
  },
  {
    name: "list_projects",
    title: "List projects",
    description: "List projects in a workspace, with their ids. Use the ids to filter or file tasks and notes.",
    inputSchema: {
      type: "object",
      properties: { workspace_id: workspaceProp },
      additionalProperties: false,
    },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z.object(optionalWorkspace).strict().parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const rows = check(
        await ctx.db
          .from("projects")
          .select("id, name, description, status, updated_at")
          .eq("workspace_id", ws)
          .is("deleted_at", null)
          .order("updated_at", { ascending: false })
          .limit(100),
        "list projects"
      ) as { id: string }[];
      const link = links(ctx.origin);
      return { workspace_id: ws, projects: rows.map((p) => ({ ...p, url: link.project(p.id) })) };
    },
  },
  {
    name: "search_workspace",
    title: "Search notes, tasks and decisions",
    description:
      "Search the user's engineering memory: notes, tasks and decision records, by words in the title or body. Use this first when asked why something was built a certain way, what was decided, or what is in flight. Returns short snippets; read a full note with get_note or a decision with get_decision.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", minLength: 1, maxLength: 100, description: "Words to look for." },
        types: {
          type: "array",
          items: { type: "string", enum: ["notes", "tasks", "decisions"] },
          description: "Limit to some kinds. Default: all three.",
        },
        limit: { type: "integer", minimum: 1, maximum: 25, default: 10, description: "Max results per kind." },
        workspace_id: workspaceProp,
      },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z
        .object({
          query: z.string().min(1).max(100),
          types: z.array(z.enum(["notes", "tasks", "decisions"])).min(1).optional(),
          limit: z.number().int().min(1).max(25).default(10),
          ...optionalWorkspace,
        })
        .strict()
        .parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const p = toIlikePattern(a.query);
      const want = new Set(a.types ?? ["notes", "tasks", "decisions"]);
      const link = links(ctx.origin);

      const [notes, tasks, decisions] = await Promise.all([
        want.has("notes")
          ? ctx.db
              .from("notes")
              .select("id, title, body_markdown, updated_at")
              .eq("workspace_id", ws)
              .is("deleted_at", null)
              .or(`title.ilike.${p},body_markdown.ilike.${p}`)
              .order("updated_at", { ascending: false })
              .limit(a.limit)
          : null,
        want.has("tasks")
          ? ctx.db
              .from("tasks")
              .select("id, title, description, status, priority, due_date")
              .eq("workspace_id", ws)
              .is("deleted_at", null)
              .or(`title.ilike.${p},description.ilike.${p}`)
              .order("updated_at", { ascending: false })
              .limit(a.limit)
          : null,
        want.has("decisions")
          ? ctx.db
              .from("decision_records")
              .select("id, note_id, title, decision, status, created_at")
              .eq("workspace_id", ws)
              .or(`title.ilike.${p},decision.ilike.${p},context.ilike.${p}`)
              .order("created_at", { ascending: false })
              .limit(a.limit)
          : null,
      ]);

      type NoteRow = { id: string; title: string; body_markdown: string; updated_at: string };
      type TaskRow = { id: string; title: string; description: string | null; status: string; priority: string; due_date: string | null };
      type DecisionRow = { id: string; note_id: string; title: string; decision: string; status: string; created_at: string };

      return {
        workspace_id: ws,
        notes: notes
          ? (check(notes, "search notes") as NoteRow[]).map((n) => ({
              id: n.id,
              title: n.title,
              snippet: snippet(n.body_markdown),
              updated_at: n.updated_at,
              url: link.note(n.id),
            }))
          : undefined,
        tasks: tasks
          ? (check(tasks, "search tasks") as TaskRow[]).map((t) => ({
              id: t.id,
              title: t.title,
              status: t.status,
              priority: t.priority,
              due_date: t.due_date,
              snippet: snippet(t.description),
              url: link.task(t.id),
            }))
          : undefined,
        decisions: decisions
          ? (check(decisions, "search decisions") as DecisionRow[]).map((d) => ({
              id: d.id,
              title: d.title,
              decision: snippet(d.decision),
              status: d.status,
              created_at: d.created_at,
              url: link.note(d.note_id),
            }))
          : undefined,
      };
    },
  },
  {
    name: "get_note",
    title: "Read a note",
    description: "Read one note in full (markdown body) by id.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", format: "uuid" } },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z.object({ id: uuid }).strict().parse(args ?? {});
      const row = check(
        await ctx.db
          .from("notes")
          .select("id, workspace_id, project_id, title, body_markdown, status, pinned, created_at, updated_at")
          .eq("id", a.id)
          .is("deleted_at", null)
          .maybeSingle(),
        "read the note"
      );
      if (!row) throw new ToolError("No note with that id, or you can't see it.");
      return { ...(row as object), url: links(ctx.origin).note(a.id) };
    },
  },
  {
    name: "create_note",
    title: "Capture a note",
    description:
      "Save a note to the workspace: a finding, an incident write-up, meeting notes, or why something was done. Markdown body. Returns the new note's id and link.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", minLength: 1, maxLength: 200 },
        body_markdown: { type: "string", maxLength: 50000, description: "Note body in markdown." },
        project_id: { type: "string", format: "uuid", description: "Optional project to file it under." },
        workspace_id: workspaceProp,
      },
      required: ["title", "body_markdown"],
      additionalProperties: false,
    },
    annotations: CREATE,
    run: async (ctx, args) => {
      const a = z
        .object({
          title: z.string().trim().min(1).max(200),
          body_markdown: z.string().max(50000),
          project_id: uuid.optional(),
          ...optionalWorkspace,
        })
        .strict()
        .parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const row = check(
        await ctx.db
          .from("notes")
          .insert({ workspace_id: ws, project_id: a.project_id ?? null, title: a.title, body_markdown: a.body_markdown })
          .select("id, title, created_at")
          .single(),
        "create the note"
      ) as { id: string };
      return { ...row, url: links(ctx.origin).note(row.id) };
    },
  },
  {
    name: "list_tasks",
    title: "List tasks",
    description:
      "List tasks, newest activity first. Filter by status and project. Without a status filter, done tasks are left out unless include_done is true.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: TASK_STATUS },
        project_id: { type: "string", format: "uuid" },
        include_done: { type: "boolean", default: false },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 30 },
        workspace_id: workspaceProp,
      },
      additionalProperties: false,
    },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z
        .object({
          status: z.enum(TASK_STATUS).optional(),
          project_id: uuid.optional(),
          include_done: z.boolean().default(false),
          limit: z.number().int().min(1).max(100).default(30),
          ...optionalWorkspace,
        })
        .strict()
        .parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      let q = ctx.db
        .from("tasks")
        .select("id, title, status, priority, due_date, project_id, updated_at")
        .eq("workspace_id", ws)
        .is("deleted_at", null);
      if (a.status) q = q.eq("status", a.status);
      else if (!a.include_done) q = q.neq("status", "done");
      if (a.project_id) q = q.eq("project_id", a.project_id);
      const rows = check(await q.order("updated_at", { ascending: false }).limit(a.limit), "list tasks") as {
        id: string;
      }[];
      const link = links(ctx.origin);
      return { workspace_id: ws, tasks: rows.map((t) => ({ ...t, url: link.task(t.id) })) };
    },
  },
  {
    name: "create_task",
    title: "Create a task",
    description: "Add a task to the workspace board. Defaults to the Todo column with no priority.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", minLength: 1, maxLength: 200 },
        description: { type: "string", maxLength: 10000 },
        status: { type: "string", enum: TASK_STATUS, default: "todo" },
        priority: { type: "string", enum: TASK_PRIORITY, default: "none" },
        due_date: { type: "string", description: "YYYY-MM-DD" },
        project_id: { type: "string", format: "uuid" },
        workspace_id: workspaceProp,
      },
      required: ["title"],
      additionalProperties: false,
    },
    annotations: CREATE,
    run: async (ctx, args) => {
      const a = z
        .object({
          title: z.string().trim().min(1).max(200),
          description: z.string().max(10000).optional(),
          status: z.enum(TASK_STATUS).default("todo"),
          priority: z.enum(TASK_PRIORITY).default("none"),
          due_date: isoDate.optional(),
          project_id: uuid.optional(),
          ...optionalWorkspace,
        })
        .strict()
        .parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const row = check(
        await ctx.db
          .from("tasks")
          .insert({
            workspace_id: ws,
            title: a.title,
            description: a.description ?? null,
            status: a.status,
            priority: a.priority,
            due_date: a.due_date ?? null,
            project_id: a.project_id ?? null,
            completed_at: a.status === "done" ? new Date().toISOString() : null,
          })
          .select("id, title, status, priority, due_date")
          .single(),
        "create the task"
      ) as { id: string };
      return { ...row, url: links(ctx.origin).task(row.id) };
    },
  },
  {
    name: "update_task",
    title: "Update a task",
    description:
      "Change a task's status, priority, title or due date. Move it to done to complete it. Pass due_date null to clear it.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", format: "uuid" },
        title: { type: "string", minLength: 1, maxLength: 200 },
        status: { type: "string", enum: TASK_STATUS },
        priority: { type: "string", enum: TASK_PRIORITY },
        due_date: { type: ["string", "null"], description: "YYYY-MM-DD, or null to clear" },
      },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: UPDATE,
    run: async (ctx, args) => {
      const a = z
        .object({
          id: uuid,
          title: z.string().trim().min(1).max(200).optional(),
          status: z.enum(TASK_STATUS).optional(),
          priority: z.enum(TASK_PRIORITY).optional(),
          due_date: isoDate.nullable().optional(),
        })
        .strict()
        .parse(args ?? {});
      const patch: Record<string, unknown> = {};
      if (a.title !== undefined) patch.title = a.title;
      if (a.priority !== undefined) patch.priority = a.priority;
      if (a.due_date !== undefined) patch.due_date = a.due_date;
      if (a.status !== undefined) {
        patch.status = a.status;
        patch.completed_at = a.status === "done" ? new Date().toISOString() : null;
      }
      if (Object.keys(patch).length === 0) throw new ToolError("Nothing to change. Pass status, priority, title or due_date.");
      const row = check(
        await ctx.db
          .from("tasks")
          .update(patch)
          .eq("id", a.id)
          .is("deleted_at", null)
          .select("id, title, status, priority, due_date")
          .maybeSingle(),
        "update the task"
      ) as { id: string } | null;
      if (!row) throw new ToolError("No task with that id, or you don't have edit access to it.");
      return { ...row, url: links(ctx.origin).task(row.id) };
    },
  },
  {
    name: "list_decisions",
    title: "List decisions",
    description:
      "List the workspace's decision records (the why behind the code), newest first. Superseded decisions are left out unless include_superseded is true.",
    inputSchema: {
      type: "object",
      properties: {
        include_superseded: { type: "boolean", default: false },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 20 },
        workspace_id: workspaceProp,
      },
      additionalProperties: false,
    },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z
        .object({
          include_superseded: z.boolean().default(false),
          limit: z.number().int().min(1).max(50).default(20),
          ...optionalWorkspace,
        })
        .strict()
        .parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      let q = ctx.db
        .from("decision_records")
        .select("id, note_id, title, decision, status, revisit_when, created_at")
        .eq("workspace_id", ws);
      if (!a.include_superseded) q = q.eq("status", "active");
      const rows = check(await q.order("created_at", { ascending: false }).limit(a.limit), "list decisions") as {
        id: string;
        note_id: string;
        decision: string;
      }[];
      const link = links(ctx.origin);
      return {
        workspace_id: ws,
        decisions: rows.map((d) => ({ ...d, decision: snippet(d.decision, 400), url: link.note(d.note_id) })),
      };
    },
  },
  {
    name: "get_decision",
    title: "Read a decision",
    description:
      "Read one decision record in full: the decision, its context, the alternatives that were rejected, consequences, and when to revisit it.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", format: "uuid" } },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z.object({ id: uuid }).strict().parse(args ?? {});
      const row = check(
        await ctx.db
          .from("decision_records")
          .select(
            "id, workspace_id, note_id, title, decision, context, alternatives, consequences, revisit_when, source_url, status, superseded_by, created_at"
          )
          .eq("id", a.id)
          .maybeSingle(),
        "read the decision"
      ) as { note_id: string } | null;
      if (!row) throw new ToolError("No decision with that id, or you can't see it.");
      return { ...row, url: links(ctx.origin).note(row.note_id) };
    },
  },
  // -------------------------------------------------------------------------
  // Life OS: areas, today, check-ins, inbox, weekly review
  // -------------------------------------------------------------------------
  {
    name: "list_areas",
    title: "List life areas",
    description:
      "List the areas of life (Health, Work, Money...) that projects, goals, habits and tasks belong to, with how many open tasks each has.",
    inputSchema: { type: "object", properties: { workspace_id: workspaceProp }, additionalProperties: false },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z.object({ ...optionalWorkspace }).strict().parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const areas = check(
        await ctx.db
          .from("life_areas")
          .select("id, name, description")
          .eq("workspace_id", ws)
          .is("archived_at", null)
          .order("position"),
        "list areas (is the Life OS migration applied?)"
      ) as { id: string; name: string; description: string | null }[];
      const open = check(
        await ctx.db
          .from("tasks")
          .select("area_id")
          .eq("workspace_id", ws)
          .is("deleted_at", null)
          .neq("status", "done")
          .not("area_id", "is", null),
        "count tasks per area"
      ) as { area_id: string }[];
      return {
        workspace_id: ws,
        areas: areas.map((ar) => ({
          ...ar,
          open_tasks: open.filter((t) => t.area_id === ar.id).length,
          url: `${ctx.origin}/areas/${ar.id}`,
        })),
      };
    },
  },
  {
    name: "get_today",
    title: "Get today",
    description:
      "The user's day in one call: tasks due or overdue, tasks in progress, today's events, habits and whether each is done, the check-in so far, and how many inbox items wait. Pass date (the user's local YYYY-MM-DD) when you know it.",
    inputSchema: {
      type: "object",
      properties: { date: { type: "string", description: "YYYY-MM-DD, the user's local date" }, workspace_id: workspaceProp },
      additionalProperties: false,
    },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z.object({ date: isoDate.optional(), ...optionalWorkspace }).strict().parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const date = a.date ?? new Date().toISOString().slice(0, 10);
      const [tasks, events, habits, entries, metrics, values, inbox] = await Promise.all([
        ctx.db
          .from("tasks")
          .select("id, title, status, priority, due_date")
          .eq("workspace_id", ws)
          .is("deleted_at", null)
          .neq("status", "done")
          .or(`due_date.lte.${date},status.eq.in_progress`)
          .order("due_date", { ascending: true, nullsFirst: false })
          .limit(50),
        ctx.db
          .from("events")
          .select("id, title, starts_at, ends_at, all_day")
          .eq("workspace_id", ws)
          .is("deleted_at", null)
          .gte("starts_at", `${date}T00:00:00`)
          .lte("starts_at", `${date}T23:59:59`)
          .order("starts_at"),
        ctx.db.from("habits").select("id, name").eq("workspace_id", ws).is("deleted_at", null),
        ctx.db.from("habit_entries").select("habit_id, completed").eq("date", date),
        ctx.db.from("metrics").select("id, key, label, unit").eq("workspace_id", ws).is("archived_at", null),
        ctx.db.from("metric_entries").select("metric_id, value").eq("workspace_id", ws).eq("date", date),
        ctx.db
          .from("quick_captures")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", ws)
          .is("triaged_into", null),
      ]);
      const done = new Set(((entries.data ?? []) as { habit_id: string; completed: boolean }[]).filter((e) => e.completed).map((e) => e.habit_id));
      const valueOf = new Map(((values.data ?? []) as { metric_id: string; value: number }[]).map((v) => [v.metric_id, Number(v.value)]));
      const link = links(ctx.origin);
      return {
        date,
        tasks: ((check(tasks, "load tasks") ?? []) as { id: string; due_date: string | null }[]).map((t) => ({
          ...t,
          overdue: Boolean(t.due_date && t.due_date < date),
          url: link.task(t.id),
        })),
        events: events.data ?? [],
        habits: ((habits.data ?? []) as { id: string; name: string }[]).map((h) => ({ ...h, done: done.has(h.id) })),
        checkin: ((metrics.data ?? []) as { id: string; key: string; label: string; unit: string | null }[]).map((m) => ({
          key: m.key,
          label: m.label,
          unit: m.unit,
          value: valueOf.get(m.id) ?? null,
        })),
        inbox_count: inbox.count ?? 0,
        url: `${ctx.origin}/today`,
      };
    },
  },
  {
    name: "log_checkin",
    title: "Log a daily check-in",
    description:
      "Record how the day is going. Pass values by metric key (mood and energy are 1-9, sleep is hours, exercise is minutes) and/or text, which is parsed: 'slept 7 hours, mood 6, ran 30 minutes'. Parts of the text that aren't check-in values are added to the inbox. Use list of keys from get_today.",
    inputSchema: {
      type: "object",
      properties: {
        values: { type: "object", additionalProperties: { type: "number" }, description: "e.g. { \"mood\": 6, \"sleep\": 7.5 }" },
        text: { type: "string", maxLength: 2000, description: "A spoken or typed check-in to parse" },
        date: { type: "string", description: "YYYY-MM-DD, the user's local date" },
        workspace_id: workspaceProp,
      },
      additionalProperties: false,
    },
    annotations: UPDATE,
    run: async (ctx, args) => {
      const a = z
        .object({
          values: z.record(z.string(), z.number()).optional(),
          text: z.string().max(2000).optional(),
          date: isoDate.optional(),
          ...optionalWorkspace,
        })
        .strict()
        .parse(args ?? {});
      if (!a.values && !a.text) throw new ToolError("Pass values, text, or both.");
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const date = a.date ?? new Date().toISOString().slice(0, 10);
      const parsed = a.text ? parseCheckin(a.text) : { values: {}, rest: [] as string[] };
      const wanted: Record<string, number> = { ...parsed.values, ...(a.values ?? {}) };

      const metrics = check(
        await ctx.db.from("metrics").select("id, key, min_value, max_value").eq("workspace_id", ws).is("archived_at", null),
        "load metrics (is the Life OS migration applied?)"
      ) as { id: string; key: string; min_value: number | null; max_value: number | null }[];
      const byKey = new Map(metrics.map((m) => [m.key, m]));
      const unknown = Object.keys(wanted).filter((k) => !byKey.has(k));
      const rows = Object.entries(wanted)
        .filter(([k]) => byKey.has(k))
        .map(([k, v]) => {
          const m = byKey.get(k)!;
          const lo = m.min_value ?? -Infinity;
          const hi = m.max_value ?? Infinity;
          return { workspace_id: ws, metric_id: m.id, date, value: Math.min(hi, Math.max(lo, v)), updated_at: new Date().toISOString() };
        });
      if (rows.length > 0) {
        check(await ctx.db.from("metric_entries").upsert(rows, { onConflict: "metric_id,date" }).select("id"), "save the check-in");
      }
      if (parsed.rest.length > 0) {
        check(
          await ctx.db
            .from("quick_captures")
            .insert(parsed.rest.map((raw_text) => ({ workspace_id: ws, raw_text })))
            .select("id"),
          "add leftovers to the inbox"
        );
      }
      return {
        date,
        saved: Object.fromEntries(rows.map((r) => [metrics.find((m) => m.id === r.metric_id)!.key, r.value])),
        sent_to_inbox: parsed.rest,
        unknown_keys: unknown,
        available_keys: metrics.map((m) => m.key),
      };
    },
  },
  {
    name: "add_to_inbox",
    title: "Add to inbox",
    description:
      "Capture one or more items (thoughts, errands, ideas, transcribed voice memos) to the inbox, to be sorted later into tasks or notes. Prefer this over create_task when the user is brain-dumping.",
    inputSchema: {
      type: "object",
      properties: {
        items: { type: "array", items: { type: "string", minLength: 1, maxLength: 2000 }, minItems: 1, maxItems: 50 },
        workspace_id: workspaceProp,
      },
      required: ["items"],
      additionalProperties: false,
    },
    annotations: CREATE,
    run: async (ctx, args) => {
      const a = z
        .object({ items: z.array(z.string().trim().min(1).max(2000)).min(1).max(50), ...optionalWorkspace })
        .strict()
        .parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const rows = check(
        await ctx.db
          .from("quick_captures")
          .insert(a.items.map((raw_text) => ({ workspace_id: ws, raw_text })))
          .select("id, raw_text"),
        "add to the inbox"
      ) as { id: string }[];
      return { added: rows.length, items: rows, url: `${ctx.origin}/inbox` };
    },
  },
  {
    name: "get_week_review",
    title: "Get a weekly review",
    description:
      "Facts for a week (tasks done, overdue, habit rate, average mood/energy/sleep, exercise) plus the saved review for that week if any: per-area scores and answers. Use it to run or discuss the user's weekly review.",
    inputSchema: {
      type: "object",
      properties: {
        date: { type: "string", description: "Any YYYY-MM-DD in the week (default: this week)" },
        workspace_id: workspaceProp,
      },
      additionalProperties: false,
    },
    annotations: READ,
    run: async (ctx, args) => {
      const a = z.object({ date: isoDate.optional(), ...optionalWorkspace }).strict().parse(args ?? {});
      const ws = await resolveWorkspace(ctx, a.workspace_id);
      const today = new Date().toISOString().slice(0, 10);
      const start = weekStart(a.date ?? today);
      const end = addDays(start, 6);
      const [tasks, habits, habitEntries, metrics, entries, review, areas] = await Promise.all([
        ctx.db
          .from("tasks")
          .select("status, due_date, completed_at, area_id")
          .eq("workspace_id", ws)
          .is("deleted_at", null)
          .or(`status.neq.done,completed_at.gte.${start}T00:00:00`),
        ctx.db.from("habits").select("id, area_id").eq("workspace_id", ws).is("deleted_at", null),
        ctx.db.from("habit_entries").select("habit_id, date, completed").gte("date", start).lte("date", end),
        ctx.db.from("metrics").select("id, key").eq("workspace_id", ws),
        ctx.db.from("metric_entries").select("metric_id, date, value").eq("workspace_id", ws).gte("date", start).lte("date", end),
        ctx.db.from("reviews").select("area_scores, answers, completed_at").eq("workspace_id", ws).eq("period", "week").eq("period_start", start).maybeSingle(),
        ctx.db.from("life_areas").select("id, name").eq("workspace_id", ws),
      ]);
      const summary = summarizeWeek({
        start,
        end,
        today,
        tasks: (check(tasks, "load tasks") ?? []) as WeekTasks,
        habits: (habits.data ?? []) as { id: string; area_id: string | null }[],
        habitEntries: (habitEntries.data ?? []) as { habit_id: string; date: string; completed: boolean }[],
        metrics: (metrics.data ?? []) as { id: string; key: string }[],
        entries: ((entries.data ?? []) as { metric_id: string; date: string; value: number }[]).map((e) => ({ ...e, value: Number(e.value) })),
      });
      const nameOf = new Map(((areas.data ?? []) as { id: string; name: string }[]).map((x) => [x.id, x.name]));
      const saved = review.data as { area_scores: Record<string, { score: number; note?: string }>; answers: unknown; completed_at: string | null } | null;
      return {
        week: { start, end },
        summary: { ...summary, activeAreas: summary.activeAreas.map((id) => nameOf.get(id) ?? id) },
        review: saved
          ? {
              completed: Boolean(saved.completed_at),
              area_scores: Object.fromEntries(Object.entries(saved.area_scores ?? {}).map(([id, s]) => [nameOf.get(id) ?? id, s])),
              answers: saved.answers,
            }
          : null,
        url: `${ctx.origin}/review`,
      };
    },
  },
];

type WeekTasks = { status: string; due_date: string | null; completed_at: string | null; area_id: string | null }[];

export function listWorkspaceToolSummaries() {
  return WORKSPACE_TOOLS.map(({ name, title, description, annotations }) => ({
    name,
    title,
    description,
    writes: !annotations.readOnlyHint,
  }));
}
