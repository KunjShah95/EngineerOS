import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import {
  applySubscription,
  checkoutReadiness,
  ensureCustomer,
  findPrice,
  getAdmin,
  getStripe,
  readBilling,
} from "@/lib/billing/server";
import { isEntitledStatus, type SubscriptionLike } from "@/lib/billing/state";
import { appOrigin } from "@/lib/app-url";
import { log } from "@/lib/logger";
import { requireWorkspaceOwner } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

const body = z.object({
  plan: z.enum(["pro", "team"]),
  interval: z.enum(["month", "year"]),
});

/**
 * Start paying, or change what you pay for.
 *
 * - No subscription yet: returns a Stripe Checkout URL.
 * - Already subscribed to something else: switches the subscription in place
 *   (prorated) and returns { updated: true }. Sending someone through Checkout
 *   again would give them two subscriptions.
 * - Already on exactly this plan: returns the billing portal URL.
 *
 * Owner-only: a subscription upgrades every workspace its buyer owns, so an
 * editor buying from someone else's workspace would pay for nothing they see.
 */
export async function POST(request: NextRequest) {
  const readiness = checkoutReadiness();
  if (!readiness.ready) return NextResponse.json({ error: "unavailable", message: readiness.reason }, { status: 503 });

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid", message: "Pick a plan and a billing period." }, { status: 400 });
  const { plan, interval } = parsed.data;

  const auth = await requireWorkspaceOwner();
  if (auth.error) {
    if (auth.error.status === 403) {
      return NextResponse.json(
        { error: "owner-only", message: "Only the workspace owner can change its plan." },
        { status: 403 }
      );
    }
    return auth.error;
  }

  const stripe = getStripe()!;
  const admin = getAdmin()!;
  const origin = appOrigin() ?? request.nextUrl.origin;

  try {
    const price = await findPrice(stripe, plan, interval);
    if (!price) {
      log("error", "billing: price missing", { plan, interval });
      return NextResponse.json(
        { error: "price-missing", message: "This plan isn't on sale yet. Run `npm run stripe:setup` to create its prices." },
        { status: 503 }
      );
    }

    const { data: authUser } = await auth.supabase.auth.getUser();
    const email = authUser.user?.email ?? null;
    const name = (authUser.user?.user_metadata?.full_name as string | undefined) ?? null;

    const stored = await readBilling(admin, auth.user.id);
    if (stored?.stripe_subscription_id && isEntitledStatus(stored.status)) {
      const sub = await stripe.subscriptions.retrieve(stored.stripe_subscription_id);
      const item = sub.items.data[0];
      if (item?.price.id === price.id) {
        const portal = await stripe.billingPortal.sessions.create({
          customer: stored.stripe_customer_id,
          return_url: `${origin}/settings?section=billing`,
        });
        return NextResponse.json({ url: portal.url });
      }
      const updated = await stripe.subscriptions.update(sub.id, {
        items: [{ id: item.id, price: price.id }],
        proration_behavior: "create_prorations",
        // Switching plans is a decision to stay; undo a pending cancellation.
        cancel_at_period_end: false,
        metadata: { ...sub.metadata, user_id: auth.user.id },
      });
      const applied = await applySubscription(admin, updated as unknown as SubscriptionLike);
      return NextResponse.json({ updated: true, plan: applied?.plan ?? plan });
    }

    const customer = await ensureCustomer(stripe, admin, { id: auth.user.id, email, name });
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: auth.user.id,
      line_items: [{ price: price.id, quantity: 1 }],
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      customer_update: { address: "auto", name: "auto" },
      ...(process.env.STRIPE_AUTOMATIC_TAX === "true" ? { automatic_tax: { enabled: true } } : {}),
      metadata: { user_id: auth.user.id, workspace_id: auth.workspace.id, plan, interval },
      subscription_data: { metadata: { user_id: auth.user.id, plan, interval } },
      success_url: `${origin}/settings?section=billing&billing=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/settings?section=billing&billing=cancelled`,
    });
    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return NextResponse.json({ url: session.url });
  } catch (err) {
    log("error", "billing: checkout failed", { message: (err as Error).message });
    return NextResponse.json(
      { error: "stripe", message: "Couldn't reach the payment provider. Nothing was charged. Try again in a moment." },
      { status: 502 }
    );
  }
}
