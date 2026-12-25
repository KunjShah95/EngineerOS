"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Archive, LayoutGrid, Pencil, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/shell/PageHeader";
import { AREA_COLORS, AREA_ICONS, AreaIcon } from "@/components/life/AreaIcon";
import { LifeSchemaNotice } from "@/components/life/LifeSchemaNotice";
import { isLifeSchemaMissing, type AreaItems, useAreaItems, useLifeAreas, useReviews, useSaveArea } from "@/hooks/useLife";
import { useWorkspace } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";
import type { LifeArea } from "@/types/database";

/**
 * Areas of life (PARA's "areas of responsibility"): the ongoing parts of a
 * life that projects, goals, habits, tasks and notes roll up into.
 */
export function AreasPage() {
  const { data: workspace } = useWorkspace();
  const ws = workspace?.id ?? null;
  const { areas, isLoading, isError, error } = useLifeAreas(ws);
  const { data: items } = useAreaItems(ws);
  const { data: reviews } = useReviews(ws, "week");
  const [editing, setEditing] = useState<Partial<LifeArea> | null>(null);

  const latestScore = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of [...(reviews ?? [])].reverse()) {
      for (const [id, s] of Object.entries(r.area_scores ?? {})) if (s?.score) m[id] = s.score;
    }
    return m;
  }, [reviews]);

  if (isError && isLifeSchemaMissing(error)) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader icon={LayoutGrid} title="Areas" />
        <LifeSchemaNotice />
      </div>
    );
  }

  const count = (key: keyof AreaItems, areaId: string, open?: (x: { status?: string }) => boolean) =>
    ((items?.[key] ?? []) as { area_id: string | null; status?: string }[]).filter(
      (x) => x.area_id === areaId && (!open || open(x))
    ).length;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        icon={LayoutGrid}
        title="Areas"
        description="The ongoing parts of your life. Everything you plan rolls up into one, so nothing important goes quiet."
        actions={
          <Button size="sm" onClick={() => setEditing({ name: "", icon: "circle", color: AREA_COLORS[5] })}>
            <Plus className="size-3.5" strokeWidth={1.5} />
            New area
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {areas.map((a) => {
            const openTasks = count("tasks", a.id, (x) => x.status !== "done");
            const projects = count("projects", a.id, (x) => x.status === "active");
            const goals = count("goals", a.id, (x) => x.status === "active");
            const habits = count("habits", a.id);
            const score = latestScore[a.id];
            return (
              <li key={a.id} className="group relative">
                <Link
                  href={`/areas/${a.id}`}
                  className="block h-full rounded-xl bg-elevated p-4 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <AreaIcon icon={a.icon} color={a.color} />
                    {score ? (
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
                        title="Score from your latest weekly review"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${a.color ?? "var(--accent)"} 14%, transparent)`,
                          color: a.color ?? "var(--accent)",
                        }}
                      >
                        {score}/10
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-3 font-medium">{a.name}</h2>
                  {a.description ? <p className="mt-0.5 line-clamp-1 text-xs text-faint">{a.description}</p> : null}
                  <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-secondary">
                    {(
                      [
                        [openTasks, "open task"],
                        [projects, "project"],
                        [goals, "goal"],
                        [habits, "habit"],
                      ] as const
                    )
                      .filter(([n]) => n > 0)
                      .map(([n, label]) => (
                        <span key={label}>
                          {n} {label}
                          {n === 1 ? "" : "s"}
                        </span>
                      ))}
                    {openTasks + projects + goals + habits === 0 ? <span className="text-faint">Nothing linked yet</span> : null}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => setEditing(a)}
                  aria-label={`Edit ${a.name}`}
                  className="absolute top-3 right-3 rounded-md p-1 text-faint opacity-0 transition-opacity hover:bg-surface-hover hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
                  style={{ right: score ? "4.5rem" : undefined }}
                >
                  <Pencil className="size-3.5" strokeWidth={1.5} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <AreaDialog workspaceId={ws} area={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function AreaDialog({
  workspaceId,
  area,
  onClose,
}: {
  workspaceId: string | null;
  area: Partial<LifeArea> | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={area !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        {area ? <AreaForm key={area.id ?? "new"} workspaceId={workspaceId} area={area} onClose={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AreaForm({
  workspaceId,
  area,
  onClose,
}: {
  workspaceId: string | null;
  area: Partial<LifeArea>;
  onClose: () => void;
}) {
  const save = useSaveArea(workspaceId);
  const [name, setName] = useState(area.name ?? "");
  const [description, setDescription] = useState(area.description ?? "");
  const [icon, setIcon] = useState(area.icon ?? "circle");
  const [color, setColor] = useState(area.color ?? AREA_COLORS[5]);

  const submit = async (patch: Partial<LifeArea>) => {
    try {
      await save.mutateAsync({ id: area.id, ...patch });
      onClose();
    } catch (err) {
      toast.error((err as Error).message.includes("duplicate") ? "You already have an area with that name." : (err as Error).message);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) void submit({ name: name.trim(), description: description.trim() || null, icon, color });
      }}
    >
      <DialogHeader>
        <DialogTitle>{area.id ? "Edit area" : "New area"}</DialogTitle>
        <DialogDescription>An ongoing part of life with a standard to keep, like Health or Home.</DialogDescription>
      </DialogHeader>
      <div className="mt-4 space-y-4">
        <div className="flex items-center gap-3">
          <AreaIcon icon={icon} color={color} size="lg" />
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" aria-label="Name" maxLength={60} autoFocus />
        </div>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What it covers (optional)"
          aria-label="Description"
        />
        <div>
          <p className="mb-1.5 text-xs font-medium text-secondary">Icon</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(AREA_ICONS).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setIcon(k)}
                aria-label={k}
                aria-pressed={icon === k}
                className={cn("rounded-lg ring-offset-2 ring-offset-popover", icon === k && "ring-2 ring-accent")}
              >
                <AreaIcon icon={k} color={color} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-medium text-secondary">Colour</p>
          <div className="flex gap-2">
            {AREA_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={c}
                aria-pressed={color === c}
                className={cn("size-6 rounded-full ring-offset-2 ring-offset-popover", color === c && "ring-2 ring-foreground")}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      </div>
      <DialogFooter className="mt-6">
        {area.id ? (
          <Button
            type="button"
            variant="ghost"
            className="mr-auto text-faint"
            onClick={() => void submit({ archived_at: new Date().toISOString() })}
          >
            <Archive className="size-3.5" strokeWidth={1.5} />
            Archive
          </Button>
        ) : null}
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!name.trim() || save.isPending}>
          {area.id ? "Save" : "Create"}
        </Button>
      </DialogFooter>
    </form>
  );
}
