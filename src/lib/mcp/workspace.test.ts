import { describe, expect, it } from "vitest";
import type { NextRequest } from "next/server";

import { bearerToken, protectedResourceMetadata } from "./oauth";
import { handleWorkspaceMessage } from "./workspace-server";
import { toIlikePattern, ToolError, type ToolContext } from "./workspace-tools";

// A db that fails loudly: these tests must never reach the database.
const ctx = {
  db: new Proxy({}, { get: () => { throw new Error("db touched"); } }),
  userId: "u1",
  origin: "https://example.test",
} as unknown as ToolContext;

const call = (name: string, args?: unknown) =>
  handleWorkspaceMessage({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, ctx);

describe("workspace MCP server", () => {
  it("negotiates the protocol and names itself", async () => {
    const r = await handleWorkspaceMessage({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }, ctx);
    expect(r?.result).toMatchObject({ protocolVersion: "2025-06-18", serverInfo: { name: "engineeros-workspace" } });
  });

  it("marks write tools as not read-only and has no delete tool", async () => {
    const r = await handleWorkspaceMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" }, ctx);
    const tools = (r?.result as { tools: { name: string; annotations: { readOnlyHint: boolean } }[] }).tools;
    const writes = tools.filter((t) => !t.annotations.readOnlyHint).map((t) => t.name).sort();
    expect(writes).toEqual(["add_to_inbox", "create_note", "create_task", "log_checkin", "update_task"]);
    expect(tools.some((t) => /delete|remove/.test(t.name))).toBe(false);
  });

  it("rejects bad arguments before touching the database", async () => {
    const r = await call("update_task", { id: "nope", status: "done" });
    expect(r?.result).toMatchObject({ isError: true });
    const extra = await call("create_task", { title: "x", workspace_id: "not-a-uuid" });
    expect(extra?.result).toMatchObject({ isError: true });
    expect((await call("add_to_inbox", { items: [] }))?.result).toMatchObject({ isError: true });
    expect((await call("log_checkin", {}))?.result).toMatchObject({ isError: true });
    expect((await call("get_today", { date: "today" }))?.result).toMatchObject({ isError: true });
  });

  it("answers unknown tools and methods with JSON-RPC errors, notifications with nothing", async () => {
    expect((await call("drop_tables"))?.error?.code).toBe(-32602);
    expect((await handleWorkspaceMessage({ jsonrpc: "2.0", id: 3, method: "resources/list" }, ctx))?.error?.code).toBe(-32601);
    expect(await handleWorkspaceMessage({ jsonrpc: "2.0", method: "notifications/initialized" }, ctx)).toBeNull();
  });
});

describe("toIlikePattern", () => {
  it("strips PostgREST filter syntax so a query can't add conditions", () => {
    const p = toIlikePattern("redis),workspace_id.neq.x,(title");
    expect(p).not.toMatch(/[(),]/);
    expect(p.startsWith("%") && p.endsWith("%")).toBe(true);
    expect(p).not.toContain(".");
  });
  it("throws a readable error when nothing is left", () => {
    expect(() => toIlikePattern("(),*%")).toThrow(ToolError);
  });
});

describe("oauth helpers", () => {
  const req = (auth?: string) =>
    ({ headers: new Headers(auth ? { authorization: auth } : {}) }) as unknown as NextRequest;
  it("reads only well-formed bearer tokens", () => {
    expect(bearerToken(req("Bearer abc.def-ghi_jkl"))).toBe("abc.def-ghi_jkl");
    expect(bearerToken(req("Basic abc"))).toBeNull();
    expect(bearerToken(req("Bearer a b"))).toBeNull();
    expect(bearerToken(req())).toBeNull();
  });
  it("advertises the connector URL as the resource", () => {
    expect(protectedResourceMetadata("https://x.test").resource).toBe("https://x.test/api/mcp/workspace");
  });
});
