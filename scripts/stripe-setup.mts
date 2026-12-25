/**
 * Create the Stripe products and prices the app sells, from the plan catalog.
 *
 *   STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup
 *
 * Safe to run again: a price whose lookup key already exists with the right
 * amount is left alone. If the amount in src/lib/saas/plans.ts changed, a new
 * price is created and the lookup key moves to it (transfer_lookup_key), so
 * new checkouts use the new amount while existing subscribers keep theirs.
 *
 * Run it once against test mode and once against live mode.
 */
import Stripe from "stripe";

import { PLANS } from "../src/lib/saas/plans.ts";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Set STRIPE_SECRET_KEY first (test key: sk_test_..., live key: sk_live_...).");
  process.exit(1);
}

const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null;
const stripe = new Stripe(key, base ? { host: base.hostname, port: Number(base.port), protocol: base.protocol.replace(":", "") as "http" } : {});

const mode = key.startsWith("sk_live_") ? "LIVE" : "test";
console.log(`Stripe ${mode} mode\n`);

for (const plan of ["pro", "team"] as const) {
  const def = PLANS[plan];
  const productSearch = await stripe.products.search({ query: `metadata['engineeros_plan']:'${plan}'` }).catch(() => null);
  let product = productSearch?.data.find((p) => p.active) ?? null;
  if (!product) {
    product = await stripe.products.create({
      name: `EngineerOS ${def.name}`,
      description: def.tagline,
      metadata: { engineeros_plan: plan },
    });
    console.log(`created product ${product.id} (${def.name})`);
  }

  for (const interval of ["month", "year"] as const) {
    const lookup = `engineeros_${plan}_${interval}`;
    const amount = (interval === "month" ? def.price.monthly : def.price.annual) * 100;
    const existing = (await stripe.prices.list({ lookup_keys: [lookup], active: true, limit: 1 })).data[0];
    if (existing && existing.unit_amount === amount && existing.currency === "usd") {
      console.log(`ok       ${lookup}  $${amount / 100}/${interval}  (${existing.id})`);
      continue;
    }
    const price = await stripe.prices.create({
      product: product.id,
      currency: "usd",
      unit_amount: amount,
      recurring: { interval },
      lookup_key: lookup,
      transfer_lookup_key: true,
      metadata: { engineeros_plan: plan },
    });
    console.log(`${existing ? "updated" : "created"}  ${lookup}  $${amount / 100}/${interval}  (${price.id})`);
  }
}

console.log(`
Next:
  1. Webhook: Developers → Webhooks → Add endpoint → https://<your-domain>/api/billing/webhook
     Events: checkout.session.completed, customer.subscription.created,
     customer.subscription.updated, customer.subscription.deleted,
     customer.subscription.paused, customer.subscription.resumed,
     invoice.paid, invoice.payment_failed
     Then set STRIPE_WEBHOOK_SECRET to its signing secret (whsec_...).
  2. Customer portal: Settings → Billing → Customer portal → turn on
     "Cancel subscriptions" and "Update payment methods", then save.
  3. Set NEXT_PUBLIC_BILLING_ENFORCED=true and redeploy.`);
