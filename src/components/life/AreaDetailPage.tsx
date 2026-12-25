"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, CheckSquare, FileText, FolderKanban, Plus, Target, TrendingUp } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaIcon } from "@/components/life/AreaIcon";
import { useAreaItems, useLifeAreas, useReviews } from "@/hooks/useLife";
import { useCreateTask } from "@/hooks/useTasks";
import { useWorkspace } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";

export function AreaDetailPage({ areaId }: { areaId: string }) {
  const { data: workspace } = useWorkspace();
  const ws = workspace?.id ?? null;
  const { areas, isLoading } = useLifeAreas(ws, { includeArchived: true });
  const { data: items, refetch } = useAreaItems(ws);
  const { data: reviews } = useReviews(ws, "week");
  const createTask = useCreateTask(ws);
  const [title, setTitle] = useState("");

  const area = areas.find((a) => a.id === areaId);
  if (isLoading) return <Skeleton className="mx-auto h-64 max-w-4xl" />;
  if (!area) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center text-sm text-secondary">
        That area doesn&apos;t exist. <Link href="/areas" className="text-accent hover:underline">Back to areas</Link>
      </div>
    );
  }

  const mine = <T extends { area_id: string | null }>(list: T[] | undefined) => (list ?? []).filter((x) => x.area_id === areaId);
  const tasks = mine(items?.tasks).filter((t) => t.status !== "done");
  const projects = mine(items?.projects);
  const goals = mine(items?.goals);
  const habits = mine(items?.habits);
  const notes = mine(items?.notes);
  const scores = (reviews ?? [])
    .filter((r) => r.area_scores?.[areaId]?.score)
    .slice(0, 8)
    .reverse()
    .map((r) => ({ week: r.period_start, score: r.area_scores[areaId].score, note: r.area_scores[areaId].note }));

  const addTask = async () => {
    const t = title.trim();
    if (!t) return;
    try {
      await createTask.mutateAsync({ title: t, status: "todo", area_id: areaId });
      setTitle("");
      void refetch();
      toast.success("Task added");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/areas" className="mb-4 inline-flex items-center gap-1 text-xs text-faint hover:text-foreground">
        <ArrowLeft className="size-3" strokeWidth={1.5} /> Areas
      </Link>
      <header className="mb-6 flex items-center gap-4 border-b border-border-subtle pb-5">
        <AreaIcon icon={area.icon} color={area.color} size="lg" />
        <div className="min-w-0">
          <h1 className="font-serif-display text-[1.75rem] font-normal leading-tight tracking-[-0.025em] md:text-3xl">{area.name}</h1>
          {area.description ? <p className="mt-1 text-sm text-secondary">{area.description}</p> : null}
        </div>
      </header>

      {scores.length > 0 ? (
        <section className="mb-6 rounded-xl bg-elevated p-4 shadow-card">
          <h2 className="mb-3 text-sm font-medium">How it&apos;s been going</h2>
          <div className="flex h-20 items-end gap-2" role="img" aria-label={`Weekly scores: ${scores.map((s) => s.score).join(", ")}`}>
            {scores.map((s) => (
              <div key={s.week} className="flex flex-1 flex-col items-center gap-1" title={s.note ?? undefined}>
                <span className="text-[10px] tabular-nums text-faint">{s.score}</span>
                <span
                  className="w-full max-w-8 rounded-t"
                  style={{ height: `${s.score * 6}px`, backgroundColor: area.color ?? "var(--accent)", opacity: 0.35 + s.score / 16 }}
                />
              </div>
            ))}
          </div>
          {scores.at(-1)?.note ? <p className="mt-3 text-xs text-secondary">Last week: {scores.at(-1)?.note}</p> : null}
        </section>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Section icon={CheckSquare} title="Open tasks" count={tasks.length}>
          <form
            className="mb-2 flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void addTask();
            }}
          >
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Add a ${area.name} task…`} className="h-8 text-sm" aria-label="New task" />
            <button type="submit" aria-label="Add task" className="rounded-md p-1.5 text-secondary hover:bg-surface-hover hover:text-foreground">
              <Plus className="size-4" strokeWidth={1.5} />
            </button>
          </form>
          <List items={tasks.map((t) => ({ id: t.id, label: t.title, href: `/tasks?task=${t.id}`, meta: t.due_date ?? undefined }))} />
        </Section>
        <Section icon={Target} title="Goals" count={goals.length}>
          <List
            items={goals.map((g) => ({
              id: g.id,
              label: g.title,
              href: "/goals",
              meta: g.target_value ? `${Math.round((g.current_value / g.target_value) * 100)}%` : g.status,
            }))}
          />
        </Section>
        <Section icon={FolderKanban} title="Projects" count={projects.length}>
          <List items={projects.map((p) => ({ id: p.id, label: p.name, href: `/projects/${p.id}`, meta: p.status }))} />
        </Section>
        <Section icon={TrendingUp} title="Habits" count={habits.length}>
          <List items={habits.map((h) => ({ id: h.id, label: h.name, href: "/habits" }))} />
        </Section>
        <Section icon={FileText} title="Notes" count={notes.length} className="md:col-span-2">
          <List items={notes.map((n) => ({ id: n.id, label: n.title || "Untitled", href: `/notes/${n.id}` }))} />
        </Section>
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  count,
  className,
  children,
}: {
  icon: typeof Target;
  title: string;
  count: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-xl bg-elevated p-4 shadow-card", className)}>
      <h2 className="mb-2 flex items-center gap-2 text-sm font-medium">
        <Icon className="size-4 text-accent" strokeWidth={1.5} />
        {title}
        <span className="text-xs font-normal text-faint">{count}</span>
      </h2>
      {children}
    </section>
  );
}

function List({ items }: { items: { id: string; label: string; href: string; meta?: string }[] }) {
  if (items.length === 0) {
    return <p className="py-1 text-xs text-faint">Nothing here yet. Set the area from any item&apos;s details.</p>;
  }
  return (
    <ul className="divide-y divide-border-subtle">
      {items.slice(0, 15).map((i) => (
        <li key={i.id}>
          <Link href={i.href} className="flex items-center justify-between gap-3 py-1.5 text-sm hover:text-accent">
            <span className="min-w-0 truncate">{i.label}</span>
            {i.meta ? <span className="shrink-0 text-[11px] text-faint">{i.meta}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
