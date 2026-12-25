import Stripe from "stripe";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { log } from "@/lib/logger";
import { isBillingEnabled } from "@/lib/saas/billing-enabled";
import {
  billingStateFor,
  priceLookupKey,
  shouldApply,
  type BillingInterval,
  type PaidPlan,
  type SubscriptionLike,
} from "@/lib/billing/state";

/**
 * Stripe and the service-role Supabase client, both optional: a deployment
 * without them simply has no checkout, and every route says so with a 503
 * instead of crashing.
 */

let stripeClient: Stripe | null | undefined;

export function getStripe(): Stripe | null {
  if (stripeClient !== undefined) return stripeClient;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return (stripeClient = null);
  // STRIPE_API_BASE points the SDK at stripe-mock or a local stand-in for
  // end-to-end tests. Unset in production.
  const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null;
  stripeClient = new Stripe(key, {
    appInfo: { name: "EngineerOS" },
    maxNetworkRetries: 2,
    ...(base
      ? {
          host: base.hostname,
          port: Number(base.port || (base.protocol === "http:" ? 80 : 443)),
          protocol: base.protocol.replace(":", "") as "http" | "https",
        }
      : {}),
  });
  return stripeClient;
}

export function getAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Everything checkout needs, or the reason it can't run. */
export function checkoutReadiness(): { ready: true } | { ready: false; reason: string } {
  if (!isBillingEnabled()) return { ready: false, reason: "Billing is not switched on for this deployment." };
  if (!process.env.STRIPE_SECRET_KEY) return { ready: false, reason: "Stripe is not configured (STRIPE_SECRET_KEY)." };
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ready: false, reason: "Billing needs SUPABASE_SERVICE_ROLE_KEY on the server." };
  }
  return { ready: true };
}

export async function findPrice(stripe: Stripe, plan: PaidPlan, interval: BillingInterval): Promise<Stripe.Price | null> {
  const prices = await stripe.prices.list({ lookup_keys: [priceLookupKey(plan, interval)], active: true, limit: 1 });
  return prices.data[0] ?? null;
}

export interface StoredBilling {
  user_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string | null;
  plan: string;
  status: string | null;
  billing_interval: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export async function readBilling(admin: SupabaseClient, userId: string): Promise<StoredBilling | null> {
  const { data, error } = await admin.from("billing_customers").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`Could not read billing: ${error.message}`);
  return (data as StoredBilling | null) ?? null;
}

/** The account's Stripe customer, created on first checkout. */
export async function ensureCustomer(
  stripe: Stripe,
  admin: SupabaseClient,
  user: { id: string; email?: string | null; name?: string | null }
): Promise<string> {
  const existing = await readBilling(admin, user.id);
  if (existing) return existing.stripe_customer_id;
  const customer = await stripe.customers.create(
    {
      email: user.email ?? undefined,
      name: user.name ?? undefined,
      metadata: { user_id: user.id },
    },
    // Two quick clicks must not create two customers.
    { idempotencyKey: `customer-${user.id}` }
  );
  const { error } = await admin
    .from("billing_customers")
    .upsert({ user_id: user.id, stripe_customer_id: customer.id }, { onConflict: "user_id", ignoreDuplicates: true });
  if (error) throw new Error(`Could not save the Stripe customer: ${error.message}`);
  // Re-read: if a parallel request won the race, use its customer.
  return (await readBilling(admin, user.id))?.stripe_customer_id ?? customer.id;
}

/** Find whose subscription this is: metadata first, then the stored customer. */
async function ownerOf(admin: SupabaseClient, sub: SubscriptionLike): Promise<string | null> {
  const fromMeta = sub.metadata?.user_id;
  if (fromMeta) return fromMeta;
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const { data } = await admin.from("billing_customers").select("user_id").eq("stripe_customer_id", customerId).maybeSingle();
  return (data as { user_id: string } | null)?.user_id ?? null;
}

/**
 * Make the database match a subscription: the account's billing row, then the
 * plan on every workspace the account owns. Idempotent, so webhooks, retries
 * and the checkout return can all call it.
 */
export async function applySubscription(
  admin: SupabaseClient,
  sub: SubscriptionLike
): Promise<{ userId: string; plan: string } | null> {
  const userId = await ownerOf(admin, sub);
  if (!userId) {
    log("warn", "billing: subscription with no known owner", { subscription: sub.id });
    return null;
  }
  const stored = await readBilling(admin, userId);
  if (!shouldApply(stored, sub)) {
    log("info", "billing: ignoring stale subscription event", { subscription: sub.id });
    return { userId, plan: stored?.plan ?? "free" };
  }
  const state = billingStateFor(sub);
  const { error } = await admin
    .from("billing_customers")
    .upsert({ user_id: userId, ...state, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) throw new Error(`Could not save billing state: ${error.message}`);

  const { error: wsError } = await admin
    .from("workspaces")
    .update({ plan: state.plan })
    .eq("owner_id", userId)
    .is("deleted_at", null);
  if (wsError) throw new Error(`Could not update workspace plans: ${wsError.message}`);
  log("info", "billing: plan applied", { userId, plan: state.plan, status: state.status });
  return { userId, plan: state.plan };
}

/** Fetch fresh: event payloads can arrive out of order, Stripe's current copy can't. */
export async function syncSubscriptionById(stripe: Stripe, admin: SupabaseClient, id: string) {
  const sub = await stripe.subscriptions.retrieve(id);
  return applySubscription(admin, sub as unknown as SubscriptionLike);
}
