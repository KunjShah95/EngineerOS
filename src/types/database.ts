// EngineerOS database types.
// Hand-written to match supabase/migrations/. Keep in sync when a migration
// adds a column; `supabase gen types typescript` can regenerate these once the
// project is linked (see README → Types).

export type ProjectStatus = "active" | "paused" | "archived";
export type TaskStatus = "backlog" | "todo" | "in_progress" | "done";
export type TaskPriority = "none" | "low" | "medium" | "high" | "urgent";
export type NoteStatus = "draft" | "active" | "archived";
export type CaptureType = "note" | "task";

/** Billing tier. Mirrors `public.workspace_plan` and lib/saas/plans.ts. */
export type WorkspacePlan = "free" | "pro" | "team";
/** Membership role. Mirrors `public.workspace_role`. */
export type WorkspaceRole = "owner" | "editor" | "viewer";

export interface Workspace {
  id: string;
  owner_id: string;
  name: string;
  /** Where reminder + digest emails go (null = none — in-app feed only). */
  email: string | null;
  weekly_digest: boolean;
  /**
   * Absent on deployments that predate 20260914000001_saas_plans_tenancy.sql.
   * Optional rather than defaulted so `getEntitlements()` can tell "free tier"
   * apart from "billing not configured here yet" — the difference between
   * enforcing limits and enforcing none.
   */
  plan?: WorkspacePlan | null;
  trial_ends_at?: string | null;
  onboarded_at?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

/** A workspace the signed-in user belongs to, with their role in it. */
export interface WorkspaceWithRole extends Workspace {
  /** Null when the membership layer isn't applied and only owner_id matches. */
  role: WorkspaceRole | null;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  invited_by: string | null;
  joined_at: string;
  /** Joined from `users`; null if that profile is somehow missing. */
  email?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
}

export interface WorkspaceInvite {
  id: string;
  workspace_id: string;
  email: string;
  role: WorkspaceRole;
  token: string;
  invited_by: string | null;
  accepted_at: string | null;
  expires_at: string;
  created_at: string;
}


export interface Profile {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  color: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  workspace_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  /** Local "HH:MM" start time on the due date (null = untimed → all-day strip). */
  due_time: string | null;
  /** Scheduled block length in minutes when due_time is set (default 60). */
  duration_minutes: number | null;
  estimate: number | null;
  position: number;
  subtasks: Subtask[];
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  deleted_at: string | null;
  /** URL of the GitHub issue this task was imported from, if any. */
  source_url: string | null;
  time_spent: number | null;
  /** What kind of work this is. Absent on deployments without the 20261216 migration. */
  type?: TaskType;
  /** Workspace member the task is assigned to. */
  assignee_id?: string | null;
  /** Who created the task (null for tasks older than the column). */
  created_by?: string | null;
  /** Life area (Life OS migration). */
  area_id?: string | null;
}

export type TaskType = 'task' | 'bug' | 'feature' | 'improvement' | 'chore';

/** A reference file on a task — visible only to admins, the assignee and the creator. */
export interface TaskAttachment {
  id: string;
  task_id: string;
  workspace_id: string;
  uploaded_by: string | null;
  name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  workspace_id: string;
  body: string;
  created_at: string;
}

export type EventColor = 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'gray';

/** A timed calendar event. Named CalendarEvent to avoid clashing with DOM `Event`. */
export interface CalendarEvent {
  id: string;
  workspace_id: string;
  title: string;
  description: string;
  location: string | null;
  color: EventColor;
  all_day: boolean;
  starts_at: string; // ISO timestamptz
  ends_at: string;   // ISO timestamptz
  rrule_freq: 'daily' | 'weekly' | 'monthly' | null;
  rrule_interval: number | null;
  rrule_byday: string[] | null;
  rrule_until: string | null;
  remind_minutes: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  /** Local YYYY-MM-DD of this expanded occurrence — set only on recurrence instances. */
  instanceDate?: string;
}

/** "task_id depends on depends_on_task_id" edge. */
export interface TaskDependency {
  task_id: string;
  depends_on_task_id: string;
  created_at: string;
}

/** Append-only activity entry per task (written by DB triggers). */
export interface TaskActivityRow {
  id: string;
  task_id: string;
  workspace_id: string;
  action: "created" | "updated" | "comment_added" | "dependency_added" | "dependency_removed";
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Snippet {
  id: string;
  workspace_id: string;
  title: string;
  body: string;
  language: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Contact {
  id: string;
  workspace_id: string;
  name: string;
  email: string | null;
  role: string | null;
  company: string | null;
  notes_markdown: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface NoteVersion {
  id: string;
  note_id: string;
  workspace_id: string;
  title: string;
  body_markdown: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------
export type HabitFrequency = "daily" | "weekly";

export interface Habit {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  color: string | null;
  frequency: HabitFrequency;
  target_days: number[] | null;
  area_id?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface HabitEntry {
  id: string;
  habit_id: string;
  date: string;
  completed: boolean;
  note: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Goals / OKRs
// ---------------------------------------------------------------------------
export type GoalStatus = "active" | "achieved" | "abandoned";

export interface Goal {
  id: string;
  workspace_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  target_value: number | null;
  current_value: number;
  unit: string | null;
  due_date: string | null;
  status: GoalStatus;
  area_id?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Note {
  id: string;
  workspace_id: string;
  project_id: string | null;
  title: string;
  body_markdown: string;
  status: NoteStatus;
  pinned: boolean;
  /** GitHub PR this note was captured from (merged-PR webhook); null for hand-written notes. */
  source_url?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

/** AI-extracted ADR for a note (decision_records). One per note. */
export interface DecisionRecord {
  id: string;
  workspace_id: string;
  note_id: string;
  title: string;
  decision: string;
  context: string;
  alternatives: { option: string; rejected_because: string }[];
  consequences: string;
  revisit_when: string;
  source_url: string | null;
  model: string | null;
  status: "active" | "superseded";
  superseded_by: string | null;
  created_at: string;
  updated_at: string;
}

/** A newer decision suspected of reversing an earlier one (decision_conflicts). */
export interface DecisionConflict {
  id: string;
  workspace_id: string;
  decision_id: string;
  earlier_decision_id: string;
  relation: "supersedes" | "conflicts";
  reason: string;
  status: "open" | "accepted" | "dismissed";
  created_at: string;
  resolved_at: string | null;
}

export interface DailyNote {
  id: string;
  workspace_id: string;
  date: string;
  morning_goals: string | null;
  journal: string | null;
  learned: string | null;
  wins: string | null;
  problems: string | null;
  tomorrow: string | null;
  created_at: string;
  updated_at: string;
}

export interface Tag {
  id: string;
  workspace_id: string;
  name: string;
  color: string | null;
}

export interface QuickCapture {
  id: string;
  workspace_id: string;
  raw_text: string;
  triaged_into: CaptureType | null;
  triaged_id: string | null;
  created_at: string;
}

/** Project with aggregate counts, from a related-count select. */
export interface ProjectWithCounts extends Project {
  tasks: { count: number }[];
  notes: { count: number }[];
}

/** Task with its project resolved for card rendering. */
export interface TaskWithProject extends Task {
  project: { id: string; name: string; color: string | null } | null;
  /** Labels, embedded through task_tags. */
  task_tags?: { tag: Pick<Tag, 'id' | 'name' | 'color'> | null }[];
}

/** Note with its project and tags resolved. */
export interface NoteWithRelations extends Note {
  project: { id: string; name: string; color: string | null } | null;
  note_tags: { tag: Tag }[];
}

export interface TagWithUsage extends Tag {
  notes: { count: number }[];
  tasks: { count: number }[];
}

// ---------------------------------------------------------------------------
// Group B — integrations, voice notes, AI summaries, PDF documents
// ---------------------------------------------------------------------------

export type IntegrationProvider = "github";

export interface Integration {
  id: string;
  workspace_id: string;
  provider: IntegrationProvider;
  provider_user_id: string;
  username: string | null;
  avatar_url: string | null;
  /** Server-side only — never sent to the client. */
  access_token: string;
  scopes: string[] | null;
  connected_at: string;
  updated_at: string;
}

export interface VoiceNote {
  id: string;
  workspace_id: string;
  note_id: string | null;
  storage_path: string;
  duration_ms: number;
  transcript: string | null;
  status: "recorded" | "transcribing" | "transcribed" | "failed";
  created_at: string;
}

export type SummaryEntityType = "note" | "task" | "daily_note";

export interface AiSummary {
  id: string;
  workspace_id: string;
  entity_type: SummaryEntityType;
  entity_id: string;
  summary: string;
  model: string;
  created_at: string;
}

export interface PdfDocument {
  id: string;
  workspace_id: string;
  project_id: string | null;
  title: string;
  storage_path: string | null;
  text_content: string;
  char_count: number;
  created_at: string;
}

/** A file attached to a note (object lives in the private "attachments" bucket). */
export interface NoteAttachment {
  id: string;
  note_id: string;
  workspace_id: string;
  name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
}

export type ResourceKind = "code" | "bookmark" | "reading" | "architecture" | "meeting";
export type ReadingStatus = "want" | "reading" | "done";

export interface ResourceMetadata {
  url?: string;
  language?: string;
  read_status?: ReadingStatus;
  meeting_date?: string | null;
  attendees?: string[];
}

/** Resource row mapping to public.resources. */
export interface Resource {
  id: string;
  workspace_id: string;
  project_id: string | null;
  kind: ResourceKind;
  title: string;
  body_markdown: string;
  status: NoteStatus;
  pinned: boolean;
  metadata: ResourceMetadata;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

/** Resource with project + tags resolved for card rendering. */
export interface ResourceWithRelations extends Resource {
  project: { id: string; name: string; color: string | null } | null;
  resource_tags: { tag: Tag }[];
}

// ---------------------------------------------------------------------------
// Phase 8a — semantic search (embeddings table + semantic_search RPC)
// ---------------------------------------------------------------------------

export type EmbeddingEntity = "note" | "task" | "resource" | "daily_note" | "pdf" | "project";

/** One ranked hit from the semantic_search RPC (or the local keyword scorer). */
export interface SemanticMatch {
  entity_type: EmbeddingEntity;
  entity_id: string;
  chunk_index: number;
  content: string;
  score: number;
  /** Resource kind (code/bookmark/reading/architecture/meeting) — for routing. */
  kind?: string | null;
  /** ISO date for daily_note hits — for routing to /daily/:date. */
  date?: string | null;
}

// ---------------------------------------------------------------------------
// Phase 8b — workspace Q&A / RAG assistant (chat_threads + chat_messages)
// ---------------------------------------------------------------------------

export type ChatRole = "user" | "assistant";

/** Which retriever produced a source. Surfaced in the "why this answer" panel. */
export type RetrievalMode = "semantic" | "keyword" | "structured" | "time-travel";

/**
 * A cited source attached to an assistant chat message.
 *
 * `retrieval`/`chunk_index`/`snippet` are the retrieval inspector's payload:
 * they let a reader see exactly which excerpt was cited and how it was found,
 * instead of taking the answer on faith. Older messages simply don't have them
 * (the column is jsonb, so the shape widens without a migration).
 */
export interface ChatSource {
  entity_type: EmbeddingEntity;
  entity_id: string;
  title: string;
  href: string;
  score: number;
  /** Which retriever picked this source. */
  retrieval?: RetrievalMode;
  /** Ordinal of the cited chunk inside the entity's index, when known. */
  chunk_index?: number;
  /** Short excerpt of the exact text the answer was built from. */
  snippet?: string;
  /** Time travel: the date this answer is pinned to (ISO yyyy-mm-dd). */
  as_of?: string;
  /** Time travel: the cited note changed after the pinned date. */
  changed_since?: boolean;
  /** Time travel: compact "what changed since" summary. */
  diff_summary?: string;
}

export interface ChatThread {
  id: string;
  workspace_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ChatMessage {
  id: string;
  thread_id: string;
  role: ChatRole;
  content: string;
  sources: ChatSource[];
  model: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Phase 9 — Knowledge Graph (note_links + graph shapes)
// ---------------------------------------------------------------------------

/** Directed note→note link (note_id links TO linked_note_id). */
export interface NoteLink {
  note_id: string;
  linked_note_id: string;
  created_at: string;
}

/** Entity kinds the knowledge graph visualizes. */
export type GraphEntityKind = "note" | "task" | "resource";

/** One node in the graph. */
export interface GraphNode {
  id: string;
  kind: GraphEntityKind;
  label: string;
  href: string;
  /** Resource kind (code/bookmark/...) or task status or "note". */
  meta: string | null;
  /** Optional project color for node tinting. */
  color: string | null;
  /** Owning project (null = unfiled) — powers the project filter. */
  project_id: string | null;
}

/** Edge provenance — the graph legend explains each type. */
export type GraphEdgeKind = "task_note" | "note_link" | "wikilink";

export interface GraphEdge {
  source: string;
  target: string;
  kind: GraphEdgeKind;
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// ---------------------------------------------------------------------------
// Phase 10 — Automation (rules + background job queue)
// ---------------------------------------------------------------------------

export type AutomationRuleKind = "recurring_task" | "auto_triage" | "daily_rollover";

/** Recurring-task cadence. */
export type RecurringCadence =
  | { type: "daily" }
  | { type: "weekly"; weekday: number } // 0 = Sunday … 6 = Saturday
  | { type: "monthly"; day_of_month: number }; // 1–28 (28+ clamps to month end)

export interface RecurringTaskConfig {
  title: string;
  cadence: RecurringCadence;
  project_id?: string | null;
  priority?: TaskPriority;
  description?: string;
  /** Days after creation to set the due date (0 = due today). */
  due_offset_days?: number;
  /** Minutes after task creation to enqueue an in-app reminder job (0/omitted = none). */
  remind_after_minutes?: number;
}

/** Keyword match → entity type for auto-triage. */
export interface AutoTriageRule {
  match: string;
  action: "note" | "task";
  project_id?: string | null;
}

export interface AutomationRule {
  id: string;
  workspace_id: string;
  kind: AutomationRuleKind;
  name: string;
  config: RecurringTaskConfig | AutoTriageRule | Record<string, never>;
  enabled: boolean;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export type AutomationJobKind = "auto_triage" | "reminder" | "digest";

export interface AutomationJob {
  id: string;
  workspace_id: string;
  kind: AutomationJobKind;
  status: "pending" | "running" | "done" | "failed";
  attempts: number;
  max_attempts: number;
  error: string | null;
  payload: Record<string, unknown>;
  run_at: string;
  created_at: string;
  updated_at: string;
}

/** In-app reminder materialized by the drain from a due reminder job. */
export interface ReminderRow {
  id: string;
  workspace_id: string;
  /** Source job — unique, so drain processing is idempotent. */
  job_id: string;
  rule_id: string | null;
  task_id: string | null;
  event_id: string | null;
  title: string;
  fire_at: string;
  read_at: string | null;
  created_at: string;
}



// ---------------------------------------------------------------------------
// Life OS: areas, check-in metrics, reviews
// ---------------------------------------------------------------------------
export interface LifeArea {
  id: string;
  workspace_id: string;
  name: string;
  icon: string;
  color: string | null;
  description: string | null;
  position: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export type MetricKind = 'scale' | 'number' | 'duration' | 'boolean';

export interface Metric {
  id: string;
  workspace_id: string;
  key: string;
  label: string;
  kind: MetricKind;
  unit: string | null;
  min_value: number | null;
  max_value: number | null;
  area_id: string | null;
  position: number;
  archived_at: string | null;
}

export interface MetricEntry {
  id: string;
  workspace_id: string;
  metric_id: string;
  date: string;
  value: number;
  note: string | null;
  created_at: string;
}

export type ReviewPeriod = 'week' | 'month' | 'quarter';

export interface Review {
  id: string;
  workspace_id: string;
  period: ReviewPeriod;
  period_start: string;
  area_scores: Record<string, { score: number; note?: string }>;
  answers: { went_well?: string; didnt?: string; change?: string };
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
