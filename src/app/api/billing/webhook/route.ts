import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { getAdmin, getStripe, syncSubscriptionById } from "@/lib/billing/server";
import { HANDLED_EVENTS } from "@/lib/billing/state";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

/**
 * Stripe → EngineerOS. Point a webhook endpoint at /api/billing/webhook with
 * the events below and put its signing secret in STRIPE_WEBHOOK_SECRET.
 *
 * Events: HANDLED_EVENTS in lib/billing/state.ts.
 *
 * Every handled event resolves to a subscription id, and the subscription is
 * re-read from Stripe before anything is written: deliveries arrive out of
 * order and are retried, and Stripe's current copy is the only one that is
 * always right.
 */

function subscriptionIdOf(event: Stripe.Event): string | null {
  const obj = event.data.object as unknown as Record<string, unknown>;
  if (event.type.startsWith("customer.subscription.")) return obj.id as string;
  if (event.type === "checkout.session.completed") {
    const s = obj.subscription as string | { id: string } | null;
    return typeof s === "string" ? s : (s?.id ?? null);
  }
  if (event.type.startsWith("invoice.")) {
    // The field moved between API versions.
    const parent = obj.parent as { subscription_details?: { subscription?: string | { id: string } } } | null;
    const s = parent?.subscription_details?.subscription ?? (obj.subscription as string | { id: string } | null);
    return typeof s === "string" ? s : (s?.id ?? null);
  }
  return null;
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripe = getStripe();
  const admin = getAdmin();
  if (!secret || !stripe || !admin) {
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  }

  // The signature covers the raw bytes.
  const raw = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  if (!(HANDLED_EVENTS as readonly string[]).includes(event.type)) {
    return NextResponse.json({ received: true, ignored: event.type });
  }

  const { data: seen } = await admin.from("billing_events").select("id").eq("id", event.id).maybeSingle();
  if (seen) return NextResponse.json({ received: true, duplicate: true });

  const subId = subscriptionIdOf(event);
  if (subId) {
    try {
      await syncSubscriptionById(stripe, admin, subId);
    } catch (err) {
      // 500 makes Stripe retry with backoff; nothing was recorded as handled.
      log("error", "billing: webhook processing failed", { event: event.id, type: event.type, message: (err as Error).message });
      return NextResponse.json({ error: "processing failed" }, { status: 500 });
    }
  }

  await admin.from("billing_events").insert({ id: event.id, type: event.type });
  return NextResponse.json({ received: true });
}
