import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

/**
 * OAuth plumbing for the workspace connector.
 *
 * Supabase Auth is the authorization server (its OAuth 2.1 server does client
 * registration, PKCE, tokens and refresh). This app is only the protected
 * resource: it advertises where to sign in, hosts the consent page, and
 * checks bearer tokens. Tokens are ordinary Supabase user JWTs, so RLS
 * applies to every query made with them.
 */

export const WORKSPACE_MCP_PATH = "/api/mcp/workspace";

export const CONNECTOR_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Retry-After",
  "Access-Control-Max-Age": "86400",
};

/** Origin the client used to reach us. Vercel sets x-forwarded-host/proto. */
export function publicOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  return host ? `${proto}://${host}` : req.nextUrl.origin;
}

export const authorizationServerIssuer = () => `${supabaseUrl.replace(/\/$/, "")}/auth/v1`;

/** RFC 9728 metadata, served at /.well-known/oauth-protected-resource[/api/mcp/workspace]. */
export function protectedResourceMetadata(origin: string) {
  return {
    resource: `${origin}${WORKSPACE_MCP_PATH}`,
    authorization_servers: [authorizationServerIssuer()],
    bearer_methods_supported: ["header"],
    resource_name: "EngineerOS",
    resource_documentation: `${origin}/connect`,
  };
}

export const resourceMetadataUrl = (origin: string) =>
  `${origin}/.well-known/oauth-protected-resource${WORKSPACE_MCP_PATH}`;

export function unauthorized(req: NextRequest, reason?: "invalid_token"): NextResponse {
  const parts = [`resource_metadata="${resourceMetadataUrl(publicOrigin(req))}"`];
  if (reason) parts.push(`error="${reason}"`, `error_description="The access token is missing, expired or revoked"`);
  return NextResponse.json(
    { error: reason ?? "unauthorized", message: "Sign in to EngineerOS to use this connector." },
    { status: 401, headers: { ...CONNECTOR_CORS, "WWW-Authenticate": `Bearer ${parts.join(", ")}` } }
  );
}

export function bearerToken(req: NextRequest): string | null {
  const h = req.headers.get("authorization");
  if (!h) return null;
  const m = /^Bearer\s+([A-Za-z0-9\-._~+/]+=*)$/i.exec(h.trim());
  return m ? m[1] : null;
}

// Validated tokens are cached briefly so a burst of tool calls doesn't make a
// round trip to Supabase Auth each time. Revocation takes effect within TTL.
const TTL_MS = 60_000;
const MAX_ENTRIES = 500;
const cache = new Map<string, { userId: string; expires: number }>();

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export interface AuthedCaller {
  userId: string;
  db: SupabaseClient;
}

/** Verify the token with Supabase Auth and return a client that acts as that user. */
export async function authenticate(token: string): Promise<AuthedCaller | null> {
  if (!isSupabaseConfigured()) return null;

  const db = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const key = await sha256(token);
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return { userId: hit.userId, db };

  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) {
    cache.delete(key);
    return null;
  }

  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { userId: data.user.id, expires: Date.now() + TTL_MS });
  return { userId: data.user.id, db };
}
