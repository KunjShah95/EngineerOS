"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check, Loader2, Minus } from "lucide-react";

import { BrandMark } from "@/components/brand/BrandMark";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { ease } from "@/lib/motion";

type Details = {
  authorization_id: string;
  redirect_uri: string;
  client: { id: string; name: string; uri: string; logo_uri: string };
  user: { id: string; email: string };
  scope: string;
};

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; details: Details }
  | { kind: "redirecting"; to: string };

const CAN = [
  "Search and read your notes, tasks, projects and decision records",
  "Capture new notes and create tasks",
  "Change a task's status, priority, title or due date",
];

const CANNOT = ["Delete anything: the connector has no delete tools", "Change your settings, billing or team"];

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

/** Only follow redirects Supabase built from the client's registered redirect URI. */
function safeRedirect(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.hostname === "localhost" || u.hostname === "127.0.0.1") return u.toString();
    return null;
  } catch {
    return null;
  }
}

export function ConsentScreen({ authorizationId }: { authorizationId: string | null }) {
  const [state, setState] = useState<State>(
    authorizationId ? { kind: "loading" } : { kind: "error", message: "This link is missing its authorization request." }
  );
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);

  useEffect(() => {
    if (!authorizationId) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await createClient().auth.oauth.getAuthorizationDetails(authorizationId);
      if (cancelled) return;
      if (error || !data) {
        setState({
          kind: "error",
          message: "This request has expired or was already used. Start connecting again from Claude.",
        });
        return;
      }
      if ("redirect_url" in data) {
        // Already approved before: go straight back to the app.
        const to = safeRedirect(data.redirect_url);
        if (!to) return setState({ kind: "error", message: "The app's return address isn't valid." });
        setState({ kind: "redirecting", to });
        window.location.assign(to);
        return;
      }
      setState({ kind: "ready", details: data as Details });
    })();
    return () => {
      cancelled = true;
    };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    if (state.kind !== "ready") return;
    setBusy(approve ? "approve" : "deny");
    const api = createClient().auth.oauth;
    const id = state.details.authorization_id;
    const { data, error } = approve
      ? await api.approveAuthorization(id, { skipBrowserRedirect: true })
      : await api.denyAuthorization(id, { skipBrowserRedirect: true });
    const to = data?.redirect_url ? safeRedirect(data.redirect_url) : null;
    if (error || !to) {
      setBusy(null);
      setState({ kind: "error", message: "Couldn't record your choice. Start connecting again from Claude." });
      return;
    }
    setState({ kind: "redirecting", to });
    window.location.assign(to);
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-base px-5 py-10 text-foreground">
      <div className="w-full max-w-md">
        {state.kind === "ready" ? (
          <Handshake name={state.details.client.name} />
        ) : (
          <div className="mb-8 flex justify-center">
            <BrandMark size="lg" />
          </div>
        )}

        <div className="rounded-2xl bg-elevated p-6 shadow-popover sm:p-8">
          {state.kind === "loading" && (
            <div className="flex items-center gap-3 py-6 text-sm text-secondary" role="status">
              <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
              Checking the request…
            </div>
          )}

          {state.kind === "redirecting" && (
            <div className="py-6 text-sm text-secondary" role="status">
              <p className="flex items-center gap-3">
                <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
                Returning you to {hostOf(state.to)}…
              </p>
            </div>
          )}

          {state.kind === "error" && (
            <div role="alert">
              <h1 className="font-serif-display text-2xl tracking-[-0.02em]">Can&rsquo;t connect</h1>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{state.message}</p>
              <Button asChild variant="secondary" className="mt-6 h-10 w-full">
                <Link href="/dashboard">Go to EngineerOS</Link>
              </Button>
            </div>
          )}

          {state.kind === "ready" && (
            <>
              <h1 className="font-serif-display text-[1.75rem] leading-tight tracking-[-0.02em]">
                {state.details.client.name} wants to use your EngineerOS
              </h1>
              <p className="mt-2 text-sm text-secondary">
                Signed in as <span className="text-foreground">{state.details.user.email}</span>
              </p>

              <p className="label-mono mt-6">It will act as you and can</p>
              <ul className="mt-3 space-y-2.5">
                {CAN.map((line) => (
                  <li key={line} className="flex gap-3 text-sm leading-snug">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-accent-muted text-accent">
                      <Check className="size-3" strokeWidth={2} />
                    </span>
                    {line}
                  </li>
                ))}
              </ul>

              <p className="label-mono mt-6">The connector can&rsquo;t</p>
              <ul className="mt-3 space-y-2.5">
                {CANNOT.map((line) => (
                  <li key={line} className="flex gap-3 text-sm leading-snug text-secondary">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-surface text-faint shadow-card">
                      <Minus className="size-3" strokeWidth={2} />
                    </span>
                    {line}
                  </li>
                ))}
              </ul>

              <div className="mt-6 rounded-lg bg-surface px-3.5 py-3 text-xs leading-relaxed text-secondary shadow-card">
                After you allow it, you&rsquo;ll return to{" "}
                <span className="figure-mono text-foreground">{hostOf(state.details.redirect_uri)}</span>. Only allow
                apps you started connecting yourself. App names are chosen by the app, so check the address.
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button
                  variant="secondary"
                  className="h-10"
                  disabled={busy !== null}
                  onClick={() => decide(false)}
                >
                  {busy === "deny" ? <Loader2 className="size-4 animate-spin" strokeWidth={1.5} /> : null}
                  Deny
                </Button>
                <Button className="h-10" disabled={busy !== null} onClick={() => decide(true)}>
                  {busy === "approve" ? <Loader2 className="size-4 animate-spin" strokeWidth={1.5} /> : null}
                  Allow access
                </Button>
              </div>
            </>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-faint">
          Disconnect any time in{" "}
          <Link href="/settings?section=integrations" className="text-secondary underline-offset-4 hover:underline">
            Settings → Integrations
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

/** EngineerOS and the app, joined by a line with light travelling along it. */
function Handshake({ name }: { name: string }) {
  const reduce = useReducedMotion();
  return (
    <div className="mb-8 flex items-center justify-center gap-3" aria-hidden>
      <BrandMark size="lg" />
      <svg width="88" height="8" viewBox="0 0 88 8" fill="none" className="overflow-visible">
        <line x1="0" y1="4" x2="88" y2="4" stroke="var(--border-default)" strokeWidth="1" strokeDasharray="3 3" />
        {!reduce && (
          <motion.line
            x1="0"
            y1="4"
            x2="88"
            y2="4"
            stroke="var(--accent)"
            strokeWidth="1.5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="0.18 0.82"
            initial={{ strokeDashoffset: 0.18 }}
            animate={{ strokeDashoffset: -1 }}
            transition={{ duration: 1.8, ease: ease.inOut, repeat: Infinity, repeatDelay: 0.4 }}
          />
        )}
      </svg>
      {/* A monogram, not the app's logo_uri: any app can register any logo,
          and loading it would let it track who opens this page. */}
      <span className="flex size-11 items-center justify-center rounded-xl bg-elevated text-sm font-semibold text-foreground shadow-card">
        {initials(name)}
      </span>
    </div>
  );
}
