"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CheckSquare, FileText, Inbox, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shell/PageHeader";
import { AreaPicker } from "@/components/life/AreaPicker";
import { DictateButton } from "@/components/life/DictateButton";
import { useCaptures, useCreateCapture } from "@/hooks/useCaptures";
import { useDeleteCapture, useProcessCapture } from "@/hooks/useLife";
import { useWorkspace } from "@/hooks/useWorkspace";
import type { QuickCapture } from "@/types/database";

/**
 * Capture is fast and unsorted; processing is a separate, deliberate step
 * (GTD's Capture → Clarify). Every item becomes a task, a note, or nothing.
 */
export function InboxPage() {
  const { data: workspace } = useWorkspace();
  const ws = workspace?.id ?? null;
  const { data: captures, isLoading } = useCaptures(ws);
  const create = useCreateCapture(ws);
  const [text, setText] = useState("");

  const open = (captures ?? []).filter((c) => !c.triaged_into);
  const processed = (captures ?? []).filter((c) => c.triaged_into).slice(0, 8);

  const add = async (value: string) => {
    const t = value.trim();
    if (!t) return;
    await create.mutateAsync({ raw_text: t });
    setText("");
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={Inbox}
        title="Inbox"
        description="Everything you've captured and not yet sorted. Turn each item into a task or a note, or let it go."
      />

      <form
        className="mb-6 flex flex-col gap-2 rounded-xl bg-elevated p-2 shadow-card sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          void add(text);
        }}
      >
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add to inbox…"
          aria-label="Add to inbox"
          className="border-0 bg-transparent shadow-none focus-visible:ring-0"
        />
        <DictateButton onText={(t) => void add(t)} className="self-end sm:self-auto" />
      </form>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : open.length === 0 ? (
        <div className="rounded-xl bg-elevated p-8 text-center shadow-card">
          <Inbox className="mx-auto size-6 text-faint" strokeWidth={1.5} />
          <p className="mt-2 font-medium">Inbox zero</p>
          <p className="mt-1 text-sm text-secondary">
            Capture from anywhere: the box above, ⌘K quick capture, your voice, or Claude.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {open.map((c) => (
            <InboxItem key={c.id} capture={c} workspaceId={ws} />
          ))}
        </ul>
      )}

      {processed.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-faint">Recently processed</h2>
          <ul className="space-y-1 text-sm text-secondary">
            {processed.map((c) => (
              <li key={c.id} className="flex items-center gap-2 truncate">
                {c.triaged_into === "note" ? (
                  <FileText className="size-3.5 shrink-0" strokeWidth={1.5} />
                ) : (
                  <CheckSquare className="size-3.5 shrink-0" strokeWidth={1.5} />
                )}
                <span className="truncate">{c.raw_text}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function InboxItem({ capture, workspaceId }: { capture: QuickCapture; workspaceId: string | null }) {
  const process = useProcessCapture(workspaceId);
  const remove = useDeleteCapture(workspaceId);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState("");

  const run = async (into: "task" | "note") => {
    try {
      await process.mutateAsync({ id: capture.id, text: capture.raw_text, into, areaId, dueDate: dueDate || null });
      toast.success(into === "task" ? "Task created" : "Note created");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <li className="rounded-xl bg-elevated p-4 shadow-card">
      <p className="whitespace-pre-wrap break-words text-sm">{capture.raw_text}</p>
      <p className="mt-1 text-[11px] text-faint">
        {formatDistanceToNow(new Date(capture.created_at), { addSuffix: true })}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-44">
          <AreaPicker workspaceId={workspaceId} value={areaId} onChange={setAreaId} className="h-8 w-full text-xs" />
        </div>
        <Input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          aria-label="Due date (tasks)"
          className="h-8 w-full text-xs sm:w-36"
        />
        <div className="ml-auto flex gap-1.5">
          <Button size="sm" onClick={() => void run("task")} disabled={process.isPending}>
            <CheckSquare className="size-3.5" strokeWidth={1.5} />
            Task
          </Button>
          <Button size="sm" variant="outline" onClick={() => void run("note")} disabled={process.isPending}>
            <FileText className="size-3.5" strokeWidth={1.5} />
            Note
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label="Delete"
            onClick={() => remove.mutate(capture.id)}
            disabled={remove.isPending}
          >
            <Trash2 className="size-3.5" strokeWidth={1.5} />
          </Button>
        </div>
      </div>
    </li>
  );
}
