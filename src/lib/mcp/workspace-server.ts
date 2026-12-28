import { z } from "zod";

import { MCP_ERRORS, negotiateVersion, type JsonRpcRequest, type JsonRpcResponse } from "./protocol";
import { ToolError, WORKSPACE_TOOLS, type ToolContext } from "./workspace-tools";

/**
 * Authenticated MCP server for one person's EngineerOS workspace.
 * Same transport as the public server (stateless Streamable HTTP, JSON
 * responses), but every call carries an OAuth bearer token and tools run as
 * that user.
 */

export const WORKSPACE_SERVER_INFO = {
  name: "engineeros-workspace",
  title: "EngineerOS",
  version: "1.0.0",
};

const INSTRUCTIONS =
  "EngineerOS is the user's engineering memory: notes, tasks, projects and decision records (why the code is the way it is). " +
  "Before answering questions about past work, incidents or why something was built a certain way, call search_workspace and cite the note or decision URLs you used. " +
  "Use create_note to save findings the user wants to keep, and create_task / update_task to manage their board. " +
  "Tools default to the user's own workspace; only pass workspace_id when they ask for another one.";

type Id = string | number | null;

const ok = (id: Id, result: unknown): JsonRpcResponse => ({ jsonrpc: "2.0", id, result });
const fail = (id: Id, code: number, message: string): JsonRpcResponse => ({
  jsonrpc: "2.0",
  id,
  error: { code, message },
});

const callSchema = z.object({ name: z.string(), arguments: z.unknown().optional() });
const initSchema = z.object({ protocolVersion: z.string().optional() }).passthrough();

function toolErrorText(err: unknown): string {
  if (err instanceof z.ZodError) {
    return `Invalid arguments: ${err.issues.map((i) => `${i.path.join(".") || "input"} ${i.message}`).join("; ")}`;
  }
  if (err instanceof ToolError) return err.message;
  return "Tool failed unexpectedly.";
}

/** Handle one JSON-RPC message. Resolves to null for notifications. */
export async function handleWorkspaceMessage(raw: unknown, ctx: ToolContext): Promise<JsonRpcResponse | null> {
  if (typeof raw !== "object" || raw === null || (raw as JsonRpcRequest).jsonrpc !== "2.0") {
    return fail(null, MCP_ERRORS.invalidRequest, "Invalid JSON-RPC 2.0 request");
  }
  const msg = raw as JsonRpcRequest;
  if (typeof msg.method !== "string") {
    return msg.id !== undefined ? fail(msg.id, MCP_ERRORS.invalidRequest, "Missing method") : null;
  }
  const isNotification = msg.id === undefined;
  const id: Id = msg.id ?? null;

  try {
    switch (msg.method) {
      case "initialize": {
        const p = initSchema.safeParse(msg.params ?? {});
        return ok(id, {
          protocolVersion: negotiateVersion(p.success ? p.data.protocolVersion : undefined),
          capabilities: { tools: { listChanged: false } },
          serverInfo: WORKSPACE_SERVER_INFO,
          instructions: INSTRUCTIONS,
        });
      }
      case "ping":
        return ok(id, {});
      case "tools/list":
        return ok(id, {
          tools: WORKSPACE_TOOLS.map(({ name, title, description, inputSchema, annotations }) => ({
            name,
            title,
            description,
            inputSchema,
            annotations: { title, ...annotations },
          })),
        });
      case "tools/call": {
        const parsed = callSchema.safeParse(msg.params);
        if (!parsed.success) return fail(id, MCP_ERRORS.invalidParams, "tools/call needs a tool name");
        const tool = WORKSPACE_TOOLS.find((t) => t.name === parsed.data.name);
        if (!tool) return fail(id, MCP_ERRORS.invalidParams, `Unknown tool: ${parsed.data.name}`);
        try {
          const out = await tool.run(ctx, parsed.data.arguments);
          return ok(id, {
            content: [{ type: "text", text: JSON.stringify(out) }],
            structuredContent: out,
            isError: false,
          });
        } catch (err) {
          // Reported inside the result so the model can read it and recover.
          return ok(id, { content: [{ type: "text", text: toolErrorText(err) }], isError: true });
        }
      }
      default:
        if (isNotification || msg.method.startsWith("notifications/")) return null;
        return fail(id, MCP_ERRORS.methodNotFound, `Method not found: ${msg.method}`);
    }
  } catch {
    return isNotification ? null : fail(id, MCP_ERRORS.internal, "Internal error");
  }
}
