/** JSON-RPC and MCP protocol pieces shared by MCP endpoints. */

export const SUPPORTED_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"] as const;

type Id = string | number | null;

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: Id;
  method: string;
  params?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: Id;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export const MCP_ERRORS = {
  parse: -32700,
  invalidRequest: -32600,
  methodNotFound: -32601,
  invalidParams: -32602,
  internal: -32603,
} as const;

export function negotiateVersion(requested?: string): string {
  return (SUPPORTED_VERSIONS as readonly string[]).includes(requested ?? "")
    ? (requested as string)
    : SUPPORTED_VERSIONS[0];
}
