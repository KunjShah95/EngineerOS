/**
 * Pure billing rules: which plan a Stripe subscription grants, and how prices
 * are named. No Stripe or Supabase imports, so it is unit-tested directly and
 * shared by the webhook, checkout return and the settings screen.
 */

import type { PlanId } from "@/lib/saas/plans";

export type PaidPlan = Exclude<PlanId, "free">;
export type BillingInterval = "month" | "year";

export const PAID_PLANS: PaidPlan[] = ["pro", "team"];
export const INTERVALS: BillingInterval[] = ["month", "year"];

/**
 * Stripe prices are found by lookup key, not by id, so the same code works in
 * test and live mode and `npm run stripe:setup` can create them from the plan
 * catalog. Format: engineeros_<plan>_<interval>.
 */
export function priceLookupKey(plan: PaidPlan, interval: BillingInterval): string {
  return `engineeros_${plan}_${interval}`;
}

export function parseLookupKey(key: string | null | undefined): { plan: PaidPlan; interval: BillingInterval } | null {
  const m = /^engineeros_(pro|team)_(month|year)$/.exec(key ?? "");
  return m ? { plan: m[1] as PaidPlan, interval: m[2] as BillingInterval } : null;
}

export function isPaidPlan(v: unknown): v is PaidPlan {
  return v === "pro" || v === "team";
}

export function isInterval(v: unknown): v is BillingInterval {
  return v === "month" || v === "year";
}

/** Statuses during which the customer keeps what they pay for. */
const ENTITLED = new Set(["active", "trialing", "past_due"]);

export function isEntitledStatus(status: string | null | undefined): boolean {
  return ENTITLED.has(status ?? "");
}

/** The subset of a Stripe subscription these rules read. */
export interface SubscriptionLike {
  id: string;
  status: string;
  customer: string | { id: string };
  cancel_at_period_end?: boolean | null;
  current_period_end?: number | null;
  metadata?: Record<string, string> | null;
  items: {
    data: Array<{
      current_period_end?: number | null;
      price: { lookup_key?: string | null; recurring?: { interval?: string | null } | null };
    }>;
  };
}

export interface BillingState {
  stripe_customer_id: string;
  stripe_subscription_id: string;
  plan: PlanId;
  status: string;
  billing_interval: BillingInterval | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

/**
 * What a subscription entitles its owner to. An unknown price (one not created
 * by stripe:setup) grants nothing rather than guessing.
 */
export function billingStateFor(sub: SubscriptionLike): BillingState {
  const item = sub.items.data[0];
  const parsed = parseLookupKey(item?.price.lookup_key);
  const interval = parsed?.interval ?? (isInterval(item?.price.recurring?.interval) ? item.price.recurring!.interval : null);
  // Newer API versions moved the period end onto the item.
  const periodEnd = item?.current_period_end ?? sub.current_period_end ?? null;
  return {
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    stripe_subscription_id: sub.id,
    plan: parsed && isEntitledStatus(sub.status) ? parsed.plan : "free",
    status: sub.status,
    billing_interval: (interval as BillingInterval | null) ?? null,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
  };
}

/**
 * Should an event about `incoming` replace what is stored? A stale event for an
 * old, finished subscription must not downgrade someone who has since
 * subscribed again.
 */
export function shouldApply(
  stored: { stripe_subscription_id: string | null; status: string | null } | null,
  incoming: { id: string; status: string }
): boolean {
  if (!stored?.stripe_subscription_id || stored.stripe_subscription_id === incoming.id) return true;
  if (isEntitledStatus(incoming.status)) return true;
  return !isEntitledStatus(stored.status);
}

/** "Renews Jan 3, 2027" / "Ends Jan 3, 2027" / "Payment failed" for settings. */
export function describeRenewal(s: {
  status: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}): string | null {
  if (s.status === "past_due") return "Your last payment failed. Update your card to keep your plan.";
  if (!s.current_period_end || !isEntitledStatus(s.status)) return null;
  const date = new Date(s.current_period_end).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return s.cancel_at_period_end ? `Cancelled. Your plan stays active until ${date}.` : `Renews ${date}.`;
}

/** Webhook events the app acts on; configure the Stripe endpoint with these. */
export const HANDLED_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "invoice.paid",
  "invoice.payment_failed",
] as const;
