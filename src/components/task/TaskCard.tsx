"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, GitBranch, Timer } from "lucide-react";

import { AssigneeAvatar } from "@/components/task/AssigneeAvatar";
import { useAssignees } from "@/hooks/useAssignees";
import { priorityColor, taskTypeMeta } from "@/lib/task-meta";
import { projectColorStyle } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import type { TaskWithProject } from "@/types/database";

interface TaskCardProps {
  task: TaskWithProject;
  onOpen: (id: string) => void;
  /** True when the task has an open dependency. */
  blocked?: boolean;
}

export function TaskCard({ task, onOpen, blocked = false }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { status: task.status } });
  const { people } = useAssignees(task.workspace_id);
  const assignee = task.assignee_id ? people.find((p) => p.id === task.assignee_id) : undefined;
  const type = taskTypeMeta(task.type);
  const labels = (task.task_tags ?? []).flatMap((t) => (t.tag ? [t.tag] : []));

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(task.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(task.id);
      }}
      className={cn(
        "group cursor-grab touch-none rounded-lg bg-elevated shadow-card p-3 shadow-card transition-all duration-150",
        "hover:-translate-y-0.5 hover:border-accent/30 hover:bg-surface-hover hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        "active:cursor-grabbing",
        task.status === "done" && "opacity-70"
      )}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : undefined,
        zIndex: isDragging ? 10 : undefined,
        borderLeft: `3px solid ${priorityColor(task.priority)}`,
      }}
    >
      <div className="flex items-start gap-2">
        <type.icon
          className="mt-0.5 size-3.5 shrink-0"
          strokeWidth={1.5}
          style={{ color: type.color }}
          aria-label={type.label}
        />
        <p
          className={cn(
            "line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-snug text-foreground",
            task.status === "done" && "text-faint line-through"
          )}
        >
          {task.title}
        </p>
        {assignee ? (
          <span title={`Assigned to ${assignee.isMe ? "you" : assignee.name}`}>
            <AssigneeAvatar name={assignee.name} url={assignee.avatarUrl} className="size-5" />
          </span>
        ) : null}
      </div>

      {labels.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {labels.slice(0, 4).map((l) => (
            <span
              key={l.id}
              className="rounded-full bg-foreground/[0.06] px-1.5 py-px text-[10px] font-medium text-secondary ring-1 ring-border-subtle"
            >
              {l.name}
            </span>
          ))}
          {labels.length > 4 ? (
            <span className="px-1 text-[10px] text-faint">+{labels.length - 4}</span>
          ) : null}
        </div>
      ) : null}

      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-faint">
        {task.project ? (
          <span className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 font-medium text-secondary">
            <span
              className="size-2 rounded-full"
              style={projectColorStyle(task.project.color)}
              aria-hidden
            />
            {task.project.name}
          </span>
        ) : null}

        {blocked && task.status !== "done" ? (
          <span
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-warning"
            title="Blocked by an open dependency"
          >
            <GitBranch className="size-3.5" strokeWidth={1.5} />
            Blocked
          </span>
        ) : null}

        {task.due_date ? (
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" strokeWidth={1.5} />
            {task.due_date}
          </span>
        ) : null}

        {task.estimate != null ? (
          <span className="inline-flex items-center gap-1">
            <Timer className="size-3.5" strokeWidth={1.5} />
            {task.estimate}h
          </span>
        ) : null}
      </div>
    </div>
  );
}
