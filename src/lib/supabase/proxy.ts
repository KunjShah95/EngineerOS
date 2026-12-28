import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { safeNextPath } from "@/lib/next-path";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/today",
  "/inbox",
  "/areas",
  "/review",
  "/projects",
  "/notes",
  "/tasks",
  "/daily",
  "/assistant",
  "/decisions",
  "/mindmap",
  "/graph",
  "/automation",
  "/pdf-chat",
  "/voice",
  "/settings",
  "/observability",
  // OAuth consent for the Claude connector: sign in first, then come back.
  "/oauth",
];

const AUTH_ROUTES = ["/login", "/register"];

export async function updateSession(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    // No credentials yet — let everything through so the UI can show setup
    // guidance instead of crashing on a redirect loop.
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: no logic between createServerClient and getUser().
  let user = null;
  try {
    const {
      data: { user: sessionUser },
    } = await supabase.auth.getUser();
    user = sessionUser;
  } catch {
    // Supabase unreachable (outage/network) — fail open instead of 500ing
    // every request; the client surfaces its own error states.
    return supabaseResponse;
  }

  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (!user && isProtected && !AUTH_ROUTES.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Keep the query: the OAuth consent page needs its authorization_id back.
    url.search = "";
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  if (user && AUTH_ROUTES.includes(pathname)) {
    // Already signed in: go where the link was headed (a plan picked on the
    // pricing page, an invite), or Today.
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return NextResponse.redirect(new URL(next, request.url));
  }

  return supabaseResponse;
}
