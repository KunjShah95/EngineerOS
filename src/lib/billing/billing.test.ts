import Stripe from "stripe";
import { describe, expect, it } from "vitest";

import { PLANS } from "@/lib/saas/plans";
import {
  billingStateFor,
  describeRenewal,
  parseLookupKey,
  priceLookupKey,
  shouldApply,
  type SubscriptionLike,
} from "./state";

const sub = (over: Partial<SubscriptionLike> & { lookup?: string | null; periodEnd?: number } = {}): SubscriptionLike => ({
  id: "sub_1",
  status: "active",
  customer: "cus_1",
  cancel_at_period_end: false,
  metadata: { user_id: "u1" },
  items: {
    data: [
      {
        current_period_end: over.periodEnd ?? 1_800_000_000,
        price: { lookup_key: over.lookup === undefined ? "engineeros_pro_year" : over.lookup, recurring: { interval: "year" } },
      },
    ],
  },
  ...over,
});

describe("price lookup keys", () => {
  it("round-trips every paid plan and interval", () => {
    for (const plan of ["pro", "team"] as const) {
      for (const interval of ["month", "year"] as const) {
        expect(parseLookupKey(priceLookupKey(plan, interval))).toEqual({ plan, interval });
      }
    }
  });
  it("rejects anything else", () => {
    expect(parseLookupKey("engineeros_free_month")).toBeNull();
    expect(parseLookupKey("pro_month")).toBeNull();
    expect(parseLookupKey(null)).toBeNull();
  });
  it("prices the year at less than twelve months", () => {
    for (const plan of ["pro", "team"] as const) {
      expect(PLANS[plan].price.annual).toBeLessThan(PLANS[plan].price.monthly * 12);
      expect(PLANS[plan].price.annual).toBeGreaterThan(0);
    }
  });
});

describe("billingStateFor", () => {
  it("grants the plan while active, trialing or past due", () => {
    for (const status of ["active", "trialing", "past_due"]) {
      expect(billingStateFor(sub({ status })).plan).toBe("pro");
    }
  });
  it("drops to free when the subscription ends", () => {
    for (const status of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused"]) {
      expect(billingStateFor(sub({ status })).plan).toBe("free");
    }
  });
  it("never grants a plan for a price it doesn't know", () => {
    expect(billingStateFor(sub({ lookup: "some_other_price" })).plan).toBe("free");
    expect(billingStateFor(sub({ lookup: null })).plan).toBe("free");
  });
  it("reads the period end from the item, falling back to the subscription", () => {
    expect(billingStateFor(sub({ periodEnd: 1_800_000_000 })).current_period_end).toBe(new Date(1_800_000_000_000).toISOString());
    const legacy = sub();
    legacy.items.data[0].current_period_end = null;
    legacy.current_period_end = 1_700_000_000;
    expect(billingStateFor(legacy).current_period_end).toBe(new Date(1_700_000_000_000).toISOString());
  });
  it("records the interval and pending cancellation", () => {
    const s = billingStateFor(sub({ cancel_at_period_end: true, customer: { id: "cus_9" } }));
    expect(s).toMatchObject({ billing_interval: "year", cancel_at_period_end: true, stripe_customer_id: "cus_9" });
  });
});

describe("shouldApply", () => {
  it("applies to a new or the same subscription", () => {
    expect(shouldApply(null, { id: "sub_1", status: "canceled" })).toBe(true);
    expect(shouldApply({ stripe_subscription_id: "sub_1", status: "active" }, { id: "sub_1", status: "canceled" })).toBe(true);
  });
  it("ignores a late cancellation of an old subscription after resubscribing", () => {
    expect(shouldApply({ stripe_subscription_id: "sub_2", status: "active" }, { id: "sub_1", status: "canceled" })).toBe(false);
  });
  it("lets a live subscription replace a finished one", () => {
    expect(shouldApply({ stripe_subscription_id: "sub_1", status: "canceled" }, { id: "sub_2", status: "active" })).toBe(true);
  });
});

describe("describeRenewal", () => {
  const end = "2027-01-03T12:00:00.000Z";
  it("says when it renews, ends, or that payment failed", () => {
    expect(describeRenewal({ status: "active", current_period_end: end, cancel_at_period_end: false })).toBe("Renews Jan 3, 2027.");
    expect(describeRenewal({ status: "active", current_period_end: end, cancel_at_period_end: true })).toMatch(/until Jan 3, 2027/);
    expect(describeRenewal({ status: "past_due", current_period_end: end, cancel_at_period_end: false })).toMatch(/payment failed/);
    expect(describeRenewal({ status: "canceled", current_period_end: end, cancel_at_period_end: false })).toBeNull();
  });
});

describe("webhook signatures", () => {
  const stripe = new Stripe("sk_test_dummy");
  const secret = "whsec_test";
  const payload = JSON.stringify({ id: "evt_1", type: "customer.subscription.updated", data: { object: { id: "sub_1" } } });
  it("accepts a correctly signed payload", () => {
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
    expect(stripe.webhooks.constructEvent(payload, header, secret).id).toBe("evt_1");
  });
  it("rejects a tampered payload or wrong secret", () => {
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
    expect(() => stripe.webhooks.constructEvent(payload.replace("sub_1", "sub_2"), header, secret)).toThrow();
    expect(() => stripe.webhooks.constructEvent(payload, header, "whsec_other")).toThrow();
  });
});
