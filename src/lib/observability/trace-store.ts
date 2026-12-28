/**
 * In-memory trace store for inspection (plan §5).
 * Suitable for local dev / single-instance; production should persist to DB.
 */

import type { Trace } from "@/lib/ai/trace";

const MAX = 200;

/** Traces hold the user's question, so they are only ever read back by the same user. */
export interface TraceOwner {
  userId: string;
  workspaceId: string;
}

const store: { owner: TraceOwner; trace: Trace }[] = [];

function ownedBy(a: TraceOwner, b: TraceOwner): boolean {
  return a.userId === b.userId && a.workspaceId === b.workspaceId;
}

export function saveTrace(trace: Trace, owner: TraceOwner): void {
  store.unshift({ owner, trace });
  if (store.length > MAX) store.length = MAX;
}

export function listTraces(owner: TraceOwner, limit = 50): Trace[] {
  return store
    .filter((e) => ownedBy(e.owner, owner))
    .slice(0, limit)
    .map((e) => e.trace);
}

export function getTrace(id: string, owner: TraceOwner): Trace | undefined {
  return store.find((e) => e.trace.id === id && ownedBy(e.owner, owner))?.trace;
}

export function clearTraces(): void {
  store.length = 0;
}