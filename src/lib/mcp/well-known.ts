import { NextResponse, type NextRequest } from "next/server";

import { isSupabaseConfigured, supabaseUrl } from "@/lib/supabase/config";

import { protectedResourceMetadata, publicOrigin } from "./oauth";

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=300",
};

export function protectedResourceResponse(req: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  return NextResponse.json(protectedResourceMetadata(publicOrigin(req)), { headers: HEADERS });
}

/**
 * Clients written against the 2025-03-26 MCP spec look for authorization
 * server metadata on the MCP server's own origin. Serve Supabase's document
 * here so they find the real endpoints (all of which stay on Supabase).
 */
export async function authorizationServerResponse() {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const base = supabaseUrl.replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/.well-known/oauth-authorization-server/auth/v1`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: "authorization_server_unavailable", message: "Enable the OAuth 2.1 server in Supabase Auth." },
        { status: 502 }
      );
    }
    return NextResponse.json(await res.json(), { headers: HEADERS });
  } catch {
    return NextResponse.json({ error: "authorization_server_unreachable" }, { status: 502 });
  }
}
