import { type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

// Next.js 16: Middleware is now called Proxy (functionally identical).
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static assets, image optimization, the bot APIs
     * (/api/mcp, /api/v1) and /.well-known metadata, which have no cookie session and must
     * not wait on Supabase. The connector checks its own bearer tokens.
     */
    "/((?!_next/static|_next/image|favicon.ico|api/mcp|api/v1|\\.well-known|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
