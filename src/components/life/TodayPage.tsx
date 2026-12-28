"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, CalendarClock, CheckCircle2, Circle, Inbox, ListTodo, Sun, TrendingUp } from "lucide-react";

import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shell/PageHeader";
import { GettingStarted } from "@/components/dashboard/GettingStarted";
import { CheckinCard } from "@/components/life/CheckinCard";
import { DictateButton } from "@/components/life/DictateButton";
import { LifeSchemaNotice } from "@/components/life/LifeSchemaNotice";
import { useCaptures, useCreateCapture } from "@/hooks/useCaptures";
import { useEvents } from "@/hooks/useEvents";
import { useHabitEntries, useHabits, useToggleHabitEntry } from "@/hooks/useHabits";
import { isLifeSchemaMissing, useMetrics } from "@/hooks/useLife";
import { useTasks, useUpdateTask } from "@/hooks/useTasks";
import { useWorkspace } from "@/hooks/useWorkspace";
import { taskTypeMeta } from "@/lib/task-meta";
import { today as todayIso } from "@/lib/life/dates";
import { cn } from "@/lib/utils";

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** One screen for the day: check in, see what's due, tick habits, capture. */
export function TodayPage() {
  const { data: workspace } = useWorkspace();
  const ws = workspace?.id ?? null;
  const date = todayIso();

  const metrics = useMetrics(ws);
  const { data: tasks } = useTasks(ws);
  const updateTask = useUpdateTask(ws);
  const { data: habits } = useHabits(ws);
  const { data: habitEntries } = useHabitEntries(ws, date, date);
  const toggleHabit = useToggleHabitEntry(ws, date, date);
  const { data: events } = useEvents(ws, date, date);
  const { data: captures } = useCaptures(ws);
  const createCapture = useCreateCapture(ws);
  const [captureText, setCaptureText] = useState("");

  const dueTasks = useMemo(
    () =>
      (tasks ?? [])
        .filter((t) => t.status !== "done" && ((t.due_date && t.due_date <= date) || t.status === "in_progress"))
        .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999")),
    [tasks, date]
  );
  const doneToday = (tasks ?? []).filter((t) => t.status === "done" && t.completed_at?.startsWith(date)).length;
  const inboxCount = (captures ?? []).filter((c) => !c.triaged_into).length;
  const habitDone = new Set((habitEntries ?? []).filter((e) => e.completed).map((e) => e.habit_id));

  const addCapture = async (text: string) => {
    const t = text.trim();
    if (!t) return;
    await createCapture.mutateAsync({ raw_text: t });
    setCaptureText("");
    toast.success("Added to Inbox");
  };

  const lifeMissing = metrics.isError && isLifeSchemaMissing(metrics.error);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        icon={Sun}
        eyebrow={new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        title={greeting()}
        description={
          dueTasks.length === 0
            ? "Nothing due. A good day to move a goal forward."
            : `${dueTasks.length} thing${dueTasks.length === 1 ? "" : "s"} on your plate${doneToday ? `, ${doneToday} done already` : ""}.`
        }
      />

      <GettingStarted />

      {/* Capture bar: type, paste, dictate (or use Wispr Flow / OS dictation in the box). */}
      <form
        className="mb-6 flex flex-col gap-2 rounded-xl bg-elevated p-2 shadow-card sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          void addCapture(captureText);
        }}
      >
        <Input
          value={captureText}
          onChange={(e) => setCaptureText(e.target.value)}
          placeholder="Capture anything: an idea, an errand, a thought…"
          aria-label="Capture to Inbox"
          className="border-0 bg-transparent shadow-none focus-visible:ring-0"
        />
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <DictateButton onText={(t) => void addCapture(t)} />
          <Link
            href="/inbox"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-secondary hover:bg-surface-hover hover:text-foreground"
          >
            <Inbox className="size-3.5" strokeWidth={1.5} />
            Inbox
            {inboxCount > 0 ? (
              <span className="rounded-full bg-accent px-1.5 text-[10px] font-semibold text-white">{inboxCount}</span>
            ) : null}
          </Link>
        </div>
      </form>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <Panel icon={ListTodo} title="Due & in progress" href="/tasks">
            {dueTasks.length === 0 ? (
              <Empty>You&apos;re clear. Pick something from the board or a goal.</Empty>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {dueTasks.slice(0, 12).map((t) => {
                  const type = taskTypeMeta(t.type);
                  const overdue = t.due_date && t.due_date < date;
                  return (
                    <li key={t.id} className="flex items-center gap-3 py-2">
                      <button
                        type="button"
                        aria-label={`Complete ${t.title}`}
                        onClick={() =>
                          updateTask.mutate(
                            { id: t.id, patch: { status: "done" } },
                            { onSuccess: () => toast.success("Done") }
                          )
                        }
                        className="shrink-0 text-faint transition-colors hover:text-success"
                      >
                        <Circle className="size-4" strokeWidth={1.5} />
                      </button>
                      <type.icon className="size-3.5 shrink-0" strokeWidth={1.5} style={{ color: type.color }} />
                      <Link href={`/tasks?task=${t.id}`} className="min-w-0 flex-1 truncate text-sm hover:underline">
                        {t.title}
                      </Link>
                      <span
                        className={cn(
                          "shrink-0 text-xs",
                          overdue ? "text-danger" : t.due_date === date ? "text-faint" : "text-warning"
                        )}
                      >
                        {overdue ? "overdue" : t.due_date === date ? "today" : "doing"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel icon={CalendarClock} title="Agenda" href="/calendar">
            {(events ?? []).length === 0 ? (
              <Empty>No events today.</Empty>
            ) : (
              <ul className="space-y-2">
                {(events ?? []).map((e) => (
                  <li key={`${e.id}-${e.starts_at}`} className="flex items-baseline gap-3 text-sm">
                    <span className="w-16 shrink-0 text-xs tabular-nums text-faint">
                      {e.all_day
                        ? "All day"
                        : new Date(e.starts_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                    </span>
                    <span className="min-w-0 truncate">{e.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          {lifeMissing ? <LifeSchemaNotice /> : ws ? <CheckinCard workspaceId={ws} date={date} /> : null}

          <Panel icon={TrendingUp} title="Habits" href="/habits">
            {(habits ?? []).length === 0 ? (
              <Empty>No habits yet.</Empty>
            ) : (
              <ul className="space-y-1">
                {(habits ?? []).map((h) => {
                  const done = habitDone.has(h.id);
                  return (
                    <li key={h.id}>
                      <button
                        type="button"
                        onClick={() => toggleHabit.mutate({ habitId: h.id, date, completed: !done })}
                        aria-pressed={done}
                        className="flex w-full items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-surface-hover"
                      >
                        {done ? (
                          <CheckCircle2 className="size-4 text-success" strokeWidth={1.5} />
                        ) : (
                          <Circle className="size-4 text-faint" strokeWidth={1.5} />
                        )}
                        <span className={cn("min-w-0 flex-1 truncate", done && "text-faint line-through")}>{h.name}</span>
                        <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: h.color ?? "var(--accent)" }} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Panel({
  icon: Icon,
  title,
  href,
  children,
}: {
  icon: typeof Sun;
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl bg-elevated p-4 shadow-card">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Icon className="size-4 text-accent" strokeWidth={1.5} />
          {title}
        </h2>
        {href ? (
          <Link href={href} className="inline-flex items-center gap-1 text-xs text-faint hover:text-foreground">
            Open <ArrowRight className="size-3" strokeWidth={1.5} />
          </Link>
        ) : null}
      </header>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-2 text-sm text-faint">{children}</p>;
}
