"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, ImagePlus, Lock, Video, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RelatedDecisions } from "@/components/decisions/RelatedDecisions";
import { AssigneeAvatar } from "@/components/task/AssigneeAvatar";
import { AreaPicker } from "@/components/life/AreaPicker";
import {
  ASSIGNMENT_MIGRATION_HINT,
  addTaskTags,
  describeTaskError,
  useCreateTask,
  type CreateTaskInput,
  type TaskFilters,
} from "@/hooks/useTasks";
import { useProjects } from "@/hooks/useProjects";
import { getOrCreateTagIds } from "@/hooks/useTags";
import { useAssignees, type Assignee } from "@/hooks/useAssignees";
import { TASK_FILE_MAX_BYTES, uploadTaskFile } from "@/hooks/useTaskAttachments";
import { PRIORITY_META, TASK_STATUS_META, TASK_TYPE_META, parseLabels } from "@/lib/task-meta";
import { cn, formatBytes } from "@/lib/utils";
import type { Project, TaskPriority, TaskStatus, TaskType } from "@/types/database";

interface TaskFormProps {
  workspaceId: string;
  filters?: TaskFilters | null;
  defaultStatus?: TaskStatus;
  trigger?: React.ReactNode;
  /** Controlled open state — used by the kanban column "+" buttons. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** What the form hands back: the task row plus the things that live beside it. */
interface TaskDraft {
  input: CreateTaskInput;
  labels: string[];
  files: File[];
}

export function TaskForm({
  workspaceId,
  filters,
  defaultStatus,
  trigger,
  open,
  onOpenChange,
}: TaskFormProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const setIsOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  const { data: projects } = useProjects(workspaceId);
  const { people, meId } = useAssignees(workspaceId);
  const createTask = useCreateTask(workspaceId, filters);
  const [phase, setPhase] = useState<string | null>(null);

  const submit = async ({ input, labels, files }: TaskDraft) => {
    setPhase("Creating…");
    try {
      const task = await createTask.mutateAsync(input);

      // The task exists now; anything below is best-effort and reported, not fatal.
      const problems: string[] = [];
      if (task.assignmentSkipped && (input.assignee_id || (input.type && input.type !== "task"))) {
        toast.warning("Type and assignee weren't saved", { description: ASSIGNMENT_MIGRATION_HINT });
      }
      if (labels.length > 0) {
        setPhase("Adding labels…");
        try {
          await addTaskTags(task.id, await getOrCreateTagIds(workspaceId, labels));
        } catch {
          problems.push("labels");
        }
      }
      let uploaded = 0;
      for (const [i, file] of files.entries()) {
        setPhase(`Uploading ${i + 1} of ${files.length}…`);
        try {
          await uploadTaskFile(workspaceId, task.id, file);
          uploaded += 1;
        } catch {
          problems.push(file.name);
        }
      }

      if (problems.length > 0) {
        toast.warning("Task created, with problems", {
          description: `Couldn't save: ${problems.join(", ")}. Open the task to try again.`,
        });
      } else {
        toast.success(
          uploaded > 0
            ? `Task created with ${uploaded} file${uploaded === 1 ? "" : "s"}`
            : "Task created"
        );
      }
      setIsOpen(false);
    } catch (error) {
      toast.error(describeTaskError(error));
    } finally {
      setPhase(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(next) => (phase ? undefined : setIsOpen(next))}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle>Create task</DialogTitle>
          <DialogDescription>
            Write it up once: what, who, how urgent, and anything they need to see.
          </DialogDescription>
        </DialogHeader>

        {/* Keyed by open state: the dialog content unmounts on close, so fields
            reset fresh on every open. */}
        <TaskFormFields
          key={isOpen ? "open" : "closed"}
          workspaceId={workspaceId}
          defaultStatus={defaultStatus ?? "todo"}
          projects={projects ?? []}
          people={people}
          meId={meId}
          phase={phase}
          onSubmit={submit}
          onCancel={() => setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

const UNASSIGNED = "unassigned";
const ME = "me";

function TaskFormFields({
  workspaceId,
  defaultStatus,
  projects,
  people,
  meId,
  phase,
  onSubmit,
  onCancel,
}: {
  workspaceId: string;
  defaultStatus: TaskStatus;
  projects: Project[];
  people: Assignee[];
  meId: string | null;
  phase: string | null;
  onSubmit: (draft: TaskDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [projectId, setProjectId] = useState<string>("none");
  const [areaId, setAreaId] = useState<string | null>(null);
  const [type, setType] = useState<TaskType>("task");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [assignee, setAssignee] = useState<string>(ME);
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [estimate, setEstimate] = useState("");
  const [labels, setLabels] = useState("");

  const inFlight = useRef(false);
  const submitting = phase !== null;
  const parsedLabels = useMemo(() => parseLabels(labels), [labels]);

  const calcDurationMinutes = (): number | null => {
    if (!dueTime || !endTime) return null;
    const [startH, startM] = dueTime.split(":").map(Number);
    const [endH, endM] = endTime.split(":").map(Number);
    const duration = endH * 60 + endM - (startH * 60 + startM);
    return duration > 0 ? duration : null;
  };

  const resolveAssignee = (): string | null => {
    if (assignee === UNASSIGNED) return null;
    if (assignee === ME) return meId;
    return assignee;
  };

  const submit = async () => {
    if (!title.trim() || inFlight.current) return;
    inFlight.current = true;
    try {
      await onSubmit({
        input: {
          title: title.trim(),
          description: description.trim() || null,
          type,
          assignee_id: resolveAssignee(),
          status,
          priority,
          project_id: projectId === "none" ? null : projectId,
          area_id: areaId,
          due_date: dueDate || null,
          due_time: dueTime || null,
          duration_minutes: calcDurationMinutes(),
          estimate: estimate ? Number(estimate) : null,
        },
        labels: parsedLabels,
        files,
      });
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="space-y-4 px-6 pb-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Project">
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger className="w-full" aria-label="Project">
                <SelectValue placeholder="No project" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No project</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Area">
            <AreaPicker workspaceId={workspaceId} value={areaId} onChange={setAreaId} />
          </Field>

          <Field label="Type">
            <Select value={type} onValueChange={(v) => setType(v as TaskType)}>
              <SelectTrigger className="w-full" aria-label="Type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TASK_TYPE_META.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    <span className="inline-flex items-center gap-2">
                      <t.icon className="size-3.5" strokeWidth={1.5} style={{ color: t.color }} />
                      {t.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field label="Summary" htmlFor="task-title">
          <Input
            id="task-title"
            placeholder="What needs to be done?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={300}
            autoFocus
            required
          />
        </Field>

        <RelatedDecisions workspaceId={workspaceId} text={title} />

        <Field label="Description" htmlFor="task-description">
          <Textarea
            id="task-description"
            placeholder="Context, steps to reproduce, acceptance criteria…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="min-h-24"
          />
        </Field>

        <FilePicker files={files} onChange={setFiles} disabled={submitting} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Assignee">
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger className="w-full" aria-label="Assignee">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {people.length === 0 ? <SelectItem value={ME}>Me</SelectItem> : null}
                {people.map((p) => (
                  <SelectItem key={p.id} value={p.isMe ? ME : p.id}>
                    <span className="inline-flex items-center gap-2">
                      <AssigneeAvatar name={p.name} url={p.avatarUrl} className="size-5" />
                      {p.isMe ? "Me" : p.name}
                    </span>
                  </SelectItem>
                ))}
                <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label="Priority">
            <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
              <SelectTrigger className="w-full" aria-label="Priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_META.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: p.color }}
                        aria-hidden
                      />
                      {p.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Status">
            <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
              <SelectTrigger className="w-full" aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TASK_STATUS_META.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Due date" htmlFor="task-due">
            <Input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>

          {dueDate ? (
            <>
              <Field label="Start time" htmlFor="task-start-time">
                <Input
                  id="task-start-time"
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                />
              </Field>
              <Field label="End time" htmlFor="task-end-time">
                <Input
                  id="task-end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  disabled={!dueTime}
                />
              </Field>
            </>
          ) : null}
        </div>

        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field label="Labels" hint="comma separated" htmlFor="task-labels">
            <Input
              id="task-labels"
              placeholder="frontend, urgent"
              value={labels}
              onChange={(e) => setLabels(e.target.value)}
            />
          </Field>
          <Field label="Estimate" hint="hrs" htmlFor="task-estimate">
            <Input
              id="task-estimate"
              type="number"
              min={0}
              step={0.5}
              placeholder="—"
              value={estimate}
              onChange={(e) => setEstimate(e.target.value)}
            />
          </Field>
        </div>

        {parsedLabels.length > 0 ? (
          <ul className="-mt-1 flex flex-wrap gap-1.5" aria-label="Labels to add">
            {parsedLabels.map((l) => (
              <li
                key={l}
                className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent ring-1 ring-accent/20"
              >
                {l}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <DialogFooter className="sticky bottom-0 border-t border-border-subtle bg-popover px-6 py-4">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={!title.trim() || submitting}>
          {phase ?? "Create"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={htmlFor} className="text-xs font-medium text-secondary">
        {label}
        {hint ? <span className="font-normal text-faint"> ({hint})</span> : null}
      </Label>
      {children}
    </div>
  );
}

const ACCEPT = "image/*,video/*,application/pdf";

function FilePicker({
  files,
  onChange,
  disabled,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  disabled: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const add = (incoming: FileList | null) => {
    if (!incoming) return;
    const next = [...files];
    for (const file of Array.from(incoming)) {
      if (file.size > TASK_FILE_MAX_BYTES) {
        toast.error(`${file.name} is larger than 50 MB`);
        continue;
      }
      const dupe = next.some(
        (f) => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified
      );
      if (!dupe) next.push(file);
    }
    onChange(next.slice(0, 10));
    if (next.length > 10) toast.message("Up to 10 files per task");
  };

  return (
    <div className="space-y-1.5">
      <p className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-secondary">
        Reference images or videos
        <span className="inline-flex items-center gap-1 font-normal text-faint">
          <Lock className="size-3" strokeWidth={1.5} aria-hidden />
          private to admins & assignee
        </span>
      </p>

      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files);
        }}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg border border-dashed border-border px-3 py-3 text-left text-sm transition-colors duration-150",
          "hover:border-accent/50 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50",
          dragging && "border-accent bg-accent/5"
        )}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-hover text-secondary">
          <ImagePlus className="size-4" strokeWidth={1.5} />
        </span>
        <span className="min-w-0">
          <span className="block font-medium text-foreground">Choose files</span>
          <span className="block text-xs text-faint">or drop them here · up to 50 MB each</span>
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />

      {files.length > 0 ? (
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {files.map((file, i) => (
            <FileChip
              key={`${file.name}-${file.lastModified}-${i}`}
              file={file}
              disabled={disabled}
              onRemove={() => onChange(files.filter((_, j) => j !== i))}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function FileChip({
  file,
  onRemove,
  disabled,
}: {
  file: File;
  onRemove: () => void;
  disabled: boolean;
}) {
  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");
  const preview = useMemo(() => (isImage ? URL.createObjectURL(file) : null), [file, isImage]);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const Icon = isVideo ? Video : FileText;

  return (
    <li className="flex min-w-0 items-center gap-2.5 rounded-lg bg-elevated p-1.5 pr-2 shadow-card">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
        <img src={preview} alt="" className="size-9 shrink-0 rounded-md object-cover" />
      ) : (
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-hover text-secondary">
          <Icon className="size-4" strokeWidth={1.5} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium text-foreground" title={file.name}>
          {file.name}
        </span>
        <span className="block text-[11px] text-faint">{formatBytes(file.size)}</span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${file.name}`}
        className="shrink-0 rounded p-1 text-faint transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <X className="size-3.5" strokeWidth={1.5} />
      </button>
    </li>
  );
}
