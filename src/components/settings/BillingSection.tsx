"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, CreditCard, ExternalLink, Info, Loader2, PartyPopper } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/hooks/useWorkspace";
import { describeRenewal, isInterval, isPaidPlan, type BillingInterval, type PaidPlan } from "@/lib/billing/state";
import { PLANS, PLAN_ORDER, isPlanId, planDefinition, type PlanId } from "@/lib/saas/plans";
import { cn } from "@/lib/utils";

interface BillingState {
  plan: string | null;
  billingEnforced: boolean;
  limits: { seats: number | null; workspaces: number | null; aiMessagesPerMonth: number | null; automationRules: number | null };
  usage: { ownedWorkspaces: number; seatsUsed: number };
  ai: { used: number; limit: number | null; unlimited: boolean; byok: boolean };
  role: string | null;
  subscription: {
    plan: string;
    status: string | null;
    billing_interval: string | null;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
  } | null;
  checkout: { available: boolean; reason?: string };
}

async function postJson(url: string, body?: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error((data.message as string) ?? "Something went wrong. Nothing was charged.");
  return data;
}

/**
 * Plan, usage and payment.
 *
 * Arriving from the pricing page (?upgrade=pro&interval=year) highlights that
 * plan; arriving back from Stripe (?billing=success&session_id=...) confirms
 * the payment with the server before celebrating, so the badge and the limits
 * change on the same screen.
 */
export function BillingSection() {
  const { data: workspace } = useWorkspace();
  const queryClient = useQueryClient();
  const [interval, setInterval] = useState<BillingInterval>("year");
  const [wanted, setWanted] = useState<PaidPlan | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [returned, setReturned] = useState<"success" | "cancelled" | null>(null);
  const handledReturn = useRef(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["billing", workspace?.id ?? ""],
    queryFn: async (): Promise<BillingState> => {
      const res = await fetch("/api/billing");
      if (!res.ok) throw new Error("Could not load billing");
      return (await res.json()) as BillingState;
    },
    enabled: Boolean(workspace?.id),
    retry: 1,
  });

  // Read ?upgrade / ?billing once, then clean the URL so a refresh doesn't
  // re-run the success flow.
  useEffect(() => {
    if (handledReturn.current) return;
    handledReturn.current = true;
    const params = new URLSearchParams(window.location.search);
    const upgrade = params.get("upgrade");
    const iv = params.get("interval");
    // URL state is only readable in the browser.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (isPaidPlan(upgrade)) setWanted(upgrade);
    if (isInterval(iv)) setInterval(iv);
    const outcome = params.get("billing");
    const sessionId = params.get("session_id");
    if (outcome === "cancelled") setReturned("cancelled");
    /* eslint-enable react-hooks/set-state-in-effect */
    if (outcome === "success" && sessionId) {
      setBusy("sync");
      postJson("/api/billing/sync", { session_id: sessionId })
        .then(async () => {
          setReturned("success");
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["billing"] }),
            queryClient.invalidateQueries({ queryKey: ["workspace"] }),
            queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
          ]);
        })
        .catch((err: Error) => toast.message("Payment received", { description: err.message }))
        .finally(() => setBusy(null));
    }
    if (outcome || upgrade) {
      const clean = new URL(window.location.href);
      for (const k of ["billing", "session_id", "upgrade", "interval"]) clean.searchParams.delete(k);
      window.history.replaceState(null, "", clean.toString());
    }
  }, [queryClient]);

  const choose = async (plan: PaidPlan) => {
    setBusy(plan);
    try {
      const res = await postJson("/api/billing/checkout", { plan, interval });
      if (typeof res.url === "string") {
        window.location.assign(res.url);
        return;
      }
      if (res.updated) {
        toast.success(`You're on ${PLANS[plan].name} now`, { description: "The difference is prorated on your next invoice." });
        await queryClient.invalidateQueries({ queryKey: ["billing"] });
        await queryClient.invalidateQueries({ queryKey: ["workspace"] });
      }
      setBusy(null);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(null);
    }
  };

  const openPortal = async () => {
    setBusy("portal");
    try {
      const res = await postJson("/api/billing/portal");
      window.location.assign(res.url as string);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(null);
    }
  };

  const header = (
    <h2 className="flex items-center gap-2 text-sm font-semibold">
      <CreditCard className="size-4 text-accent" strokeWidth={1.5} />
      Plan &amp; billing
    </h2>
  );

  if (isError) {
    return (
      <section className="rounded-lg bg-elevated p-5 shadow-card">
        {header}
        <p className="mt-3 text-sm text-secondary">Billing didn&apos;t load.</p>
        <Button size="sm" variant="secondary" className="mt-3" onClick={() => void refetch()}>
          Try again
        </Button>
      </section>
    );
  }

  if (isLoading || !data) {
    return (
      <section className="rounded-lg bg-elevated p-5 shadow-card">
        {header}
        <div className="mt-4 space-y-2">
          <div className="h-4 w-1/3 animate-pulse rounded bg-surface-hover" />
          <div className="h-24 animate-pulse rounded bg-surface-hover" />
        </div>
      </section>
    );
  }

  if (!data.billingEnforced) {
    return (
      <section className="rounded-lg bg-elevated p-5 shadow-card">
        {header}
        <p className="mt-2 text-xs text-secondary">
          This instance runs without plans, so nothing here is limited. Plans and payments switch on once billing is
          configured (see docs/billing.md).
        </p>
      </section>
    );
  }

  const currentId: PlanId = isPlanId(data.plan) ? data.plan : "free";
  const current = planDefinition(currentId);
  const sub = data.subscription;
  const renewal = sub ? describeRenewal(sub) : null;
  const isOwner = data.role === null || data.role === "owner";
  const canBuy = data.checkout.available && isOwner;
  const hasSubscription = Boolean(sub && sub.status && sub.status !== "canceled" && sub.status !== "incomplete_expired");

  return (
    <div className="space-y-4">
      {returned === "success" ? (
        <div role="status" className="flex items-start gap-3 rounded-lg border border-success/30 bg-success/10 p-4">
          <PartyPopper className="mt-0.5 size-5 shrink-0 text-success" strokeWidth={1.5} />
          <div>
            <p className="text-sm font-medium text-foreground">Welcome to {current.name}. Thank you!</p>
            <p className="mt-0.5 text-xs text-secondary">
              Your new limits are live on every workspace you own. A receipt is on its way to your inbox.
            </p>
          </div>
        </div>
      ) : null}
      {returned === "cancelled" ? (
        <div role="status" className="flex items-start gap-3 rounded-lg bg-surface-hover p-4">
          <Info className="mt-0.5 size-4 shrink-0 text-faint" strokeWidth={1.5} />
          <p className="text-sm text-secondary">Checkout cancelled. Nothing was charged.</p>
        </div>
      ) : null}
      {busy === "sync" ? (
        <div role="status" className="flex items-center gap-2 rounded-lg bg-surface-hover p-4 text-sm text-secondary">
          <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
          Confirming your payment…
        </div>
      ) : null}

      <section className="rounded-lg bg-elevated p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {header}
            <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground">{current.name}</p>
            <p className="mt-0.5 text-xs text-secondary">
              {renewal ??
                (currentId === "free"
                  ? "Free forever. Upgrade any time; your data stays exactly where it is."
                  : "Assigned to this workspace by the operator.")}
            </p>
            {sub?.billing_interval && hasSubscription ? (
              <p className="mt-0.5 text-xs text-faint">Billed {sub.billing_interval === "year" ? "yearly" : "monthly"}.</p>
            ) : null}
          </div>
          {hasSubscription ? (
            <Button size="sm" variant="secondary" onClick={() => void openPortal()} disabled={busy !== null}>
              {busy === "portal" ? <Loader2 className="size-3.5 animate-spin" /> : <ExternalLink className="size-3.5" strokeWidth={1.5} />}
              {sub?.status === "past_due" ? "Update card" : "Manage billing"}
            </Button>
          ) : null}
        </div>

        <div className="mt-5 space-y-3 border-t border-border-subtle pt-4">
          <Meter label="Workspaces you own" used={data.usage.ownedWorkspaces} limit={data.limits.workspaces} />
          <Meter label="People in this workspace" used={data.usage.seatsUsed} limit={data.limits.seats} />
          {data.ai.unlimited ? (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-secondary">
                Assistant messages
                {data.ai.byok ? <span className="mt-0.5 block text-xs text-faint">Using your own AI key, so no limit.</span> : null}
              </span>
              <span className="shrink-0 rounded bg-success/10 px-2 py-0.5 text-xs font-medium text-success">Unlimited</span>
            </div>
          ) : (
            <Meter label="Assistant messages this month" used={data.ai.used} limit={data.ai.limit} />
          )}
        </div>
      </section>

      <section className="rounded-lg bg-elevated p-5 shadow-card" aria-labelledby="plans-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="plans-heading" className="text-sm font-semibold">
            {currentId === "free" ? "Upgrade" : "Plans"}
          </h3>
          <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-lg bg-surface-hover p-0.5">
            {(["month", "year"] as const).map((iv) => (
              <button
                key={iv}
                type="button"
                role="radio"
                aria-checked={interval === iv}
                onClick={() => setInterval(iv)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                  interval === iv ? "bg-elevated text-foreground shadow-card" : "text-faint hover:text-foreground"
                )}
              >
                {iv === "month" ? "Monthly" : "Yearly"}
                {iv === "year" ? <span className="ml-1 text-[10px] text-success">2 months free</span> : null}
              </button>
            ))}
          </div>
        </div>

        {!isOwner ? (
          <p className="mt-3 text-xs text-secondary">Only the workspace owner can change its plan.</p>
        ) : !data.checkout.available ? (
          <p className="mt-3 text-xs text-warning">{data.checkout.reason ?? "Checkout isn't available right now."}</p>
        ) : null}

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {PLAN_ORDER.map((id) => {
            const plan = PLANS[id];
            const isCurrent = id === currentId;
            const highlighted = wanted === id && !isCurrent;
            const price = interval === "year" ? plan.price.annual : plan.price.monthly;
            const rank = PLAN_ORDER.indexOf(id) - PLAN_ORDER.indexOf(currentId);
            return (
              <div
                key={id}
                className={cn(
                  "flex flex-col rounded-lg border p-4 transition-shadow",
                  isCurrent ? "border-accent/40 bg-accent-muted/20" : "border-border-subtle",
                  highlighted && "border-accent shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_20%,transparent)]"
                )}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground">{plan.name}</p>
                  {isCurrent ? <span className="text-[10px] font-medium uppercase tracking-wide text-accent">Current</span> : null}
                </div>
                <p className="mt-2 tabular-nums">
                  <span className="text-2xl font-semibold text-foreground">${price}</span>
                  <span className="text-xs text-faint">
                    {plan.price.monthly === 0 ? " forever" : interval === "year" ? " / year" : " / month"}
                  </span>
                </p>
                {interval === "year" && plan.price.annual > 0 ? (
                  <p className="text-[11px] text-faint">${(plan.price.annual / 12).toFixed(2)} a month</p>
                ) : (
                  <p className="text-[11px] text-faint">&nbsp;</p>
                )}
                <ul className="mt-3 flex-1 space-y-1.5">
                  {plan.highlights.map((h) => (
                    <li key={h} className="flex gap-2 text-xs text-secondary">
                      <Check className="mt-0.5 size-3 shrink-0 text-accent" strokeWidth={2} />
                      {h}
                    </li>
                  ))}
                </ul>
                <div className="mt-4">
                  {isCurrent ? (
                    <Button size="sm" variant="secondary" className="w-full" disabled>
                      Your plan
                    </Button>
                  ) : id === "free" ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="w-full"
                      disabled={!hasSubscription || busy !== null}
                      onClick={() => void openPortal()}
                      title={hasSubscription ? "Cancel in the billing portal; you keep your plan until the period ends." : undefined}
                    >
                      {hasSubscription ? "Cancel subscription" : "Free"}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant={rank > 0 ? "default" : "secondary"}
                      className="w-full"
                      disabled={!canBuy || busy !== null}
                      onClick={() => void choose(id as PaidPlan)}
                    >
                      {busy === id ? <Loader2 className="size-3.5 animate-spin" /> : null}
                      {rank > 0 ? `Upgrade to ${plan.name}` : `Switch to ${plan.name}`}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-faint">
          Payments are handled by Stripe; we never see your card. Cancel any time from Manage billing and keep your plan
          until the end of the period you paid for. Bring your own AI key in Settings → AI Provider and the assistant
          limit no longer applies.
        </p>
      </section>
    </div>
  );
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const pct = limit === null ? 0 : Math.min(Math.round((used / limit) * 100), 100);
  const near = limit !== null && used >= limit;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3 text-sm">
        <span className="text-secondary">{label}</span>
        <span className="shrink-0 text-xs tabular-nums text-faint">
          {used}
          {limit === null ? " · unlimited" : ` / ${limit}`}
        </span>
      </div>
      {limit !== null ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-foreground/[0.06]">
          <div
            className={cn("h-full rounded-full transition-all duration-300", near ? "bg-warning" : "bg-accent")}
            style={{ width: `${pct}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
