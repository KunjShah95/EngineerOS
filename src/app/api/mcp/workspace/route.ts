import { NextResponse, type NextRequest } from "next/server";

import { limitOrNull } from "@/lib/mcp/http";
import { authenticate, bearerToken, CONNECTOR_CORS, publicOrigin, unauthorized } from "@/lib/mcp/oauth";
import { MCP_ERRORS, type JsonRpcResponse } from "@/lib/mcp/protocol";
import { handleWorkspaceMessage } from "@/lib/mcp/workspace-server";

/**
 * Authenticated MCP endpoint: the EngineerOS connector for Claude.
 *
 *   POST https://<host>/api/mcp/workspace   (Authorization: Bearer <token>)
 *
 * Without a valid token it answers 401 with a WWW-Authenticate header that
 * points at /.well-known/oauth-protected-resource, which is how Claude (and
 * any MCP client that follows the spec) discovers where to sign in.
 */

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 256 * 1024;
const MAX_BATCH = 20;

const rpcError = (code: number, message: string, status = 400) =>
  NextResponse.json(
    { jsonrpc: "2.0", id: null, error: { code, message } } satisfies JsonRpcResponse,
    { status, headers: CONNECTOR_CORS }
  );

export async function POST(req: NextRequest) {
  const limited = limitOrNull(req);
  if (limited) return limited;

  const token = bearerToken(req);
  if (!token) return unauthorized(req);
  const caller = await authenticate(token);
  if (!caller) return unauthorized(req, "invalid_token");

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return rpcError(MCP_ERRORS.invalidRequest, "Request too large", 413);
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return rpcError(MCP_ERRORS.invalidRequest, "Request too large", 413);

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return rpcError(MCP_ERRORS.parse, "Parse error");
  }

  const ctx = { ...caller, origin: publicOrigin(req) };

  if (Array.isArray(payload)) {
    if (payload.length === 0 || payload.length > MAX_BATCH) {
      return rpcError(MCP_ERRORS.invalidRequest, `Batch must contain 1-${MAX_BATCH} messages`);
    }
    const all = await Promise.all(payload.map((m) => handleWorkspaceMessage(m, ctx)));
    const responses = all.filter((r): r is JsonRpcResponse => r !== null);
    if (responses.length === 0) return new NextResponse(null, { status: 202, headers: CONNECTOR_CORS });
    return NextResponse.json(responses, { headers: CONNECTOR_CORS });
  }

  const response = await handleWorkspaceMessage(payload, ctx);
  if (response === null) return new NextResponse(null, { status: 202, headers: CONNECTOR_CORS });
  return NextResponse.json(response, { headers: CONNECTOR_CORS });
}

// Stateless: no SSE stream, no sessions.
const notAllowed = () =>
  new NextResponse(null, { status: 405, headers: { ...CONNECTOR_CORS, Allow: "POST, OPTIONS" } });

export const GET = notAllowed;
export const DELETE = notAllowed;

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CONNECTOR_CORS });
}
