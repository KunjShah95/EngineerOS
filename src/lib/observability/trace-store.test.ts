import { beforeEach, describe, expect, it } from "vitest";

import { createTrace } from "@/lib/ai/trace";
import { clearTraces, getTrace, listTraces, saveTrace } from "@/lib/observability/trace-store";

const alice = { userId: "alice", workspaceId: "ws" };
const bob = { userId: "bob", workspaceId: "ws" };

describe("trace store ownership", () => {
  beforeEach(clearTraces);

  it("returns traces to the user who asked the question", () => {
    const trace = createTrace("private question");
    saveTrace(trace, alice);
    expect(listTraces(alice)).toEqual([trace]);
    expect(getTrace(trace.id, alice)).toBe(trace);
  });

  it("hides traces from other users and other workspaces", () => {
    const trace = createTrace("private question");
    saveTrace(trace, alice);
    for (const other of [bob, { ...alice, workspaceId: "other" }]) {
      expect(listTraces(other)).toEqual([]);
      expect(getTrace(trace.id, other)).toBeUndefined();
    }
  });
});
