# Billing: going live with Stripe

EngineerOS sells two paid plans through Stripe Checkout. The plan catalogue
(prices, limits, copy) lives in `src/lib/saas/plans.ts`; this guide connects
it to a Stripe account.

| Plan | Monthly | Yearly |
| --- | --- | --- |
| Pro  | $12 | $120 |
| Team | $29 | $290 |

## How it works

- **A subscription belongs to a person, not a workspace.** Paying for Pro
  upgrades every workspace you own, including ones you create later.
- **Only Stripe can change a plan.** A database trigger rejects plan changes
  from the browser, and new workspaces are given the owner's paid plan by the
  database, whatever the client sends.
- **Webhooks keep it in sync.** Each event makes the server fetch the
  subscription from Stripe and write the result, so events that arrive out of
  order or twice do no harm. Processed event ids go into `billing_events`.
- **Returning from checkout is instant.** The success page asks the server to
  confirm the session with Stripe, so the plan changes before the webhook
  lands.
- **Changing plan** (Pro ↔ Team, monthly ↔ yearly) updates the existing
  subscription with proration. **Cancelling** happens in the Stripe customer
  portal; the plan stays active until the end of the paid period.

## Setup (about 15 minutes)

1. **Run the migration** on your Supabase project:

   ```bash
   supabase db push
   ```

   This adds `billing_customers`, `billing_events`, `account_plan()` and the
   plan guard on `workspaces`.

2. **Set the server secrets** (Vercel → Project → Settings → Environment
   Variables):

   | Variable | Value |
   | --- | --- |
   | `STRIPE_SECRET_KEY` | `sk_live_…` (or `sk_test_…` to rehearse) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API |
   | `NEXT_PUBLIC_APP_URL` | Your public origin, e.g. `https://engineeros.app` |

3. **Create the products and prices**:

   ```bash
   STRIPE_SECRET_KEY=sk_live_… npm run stripe:setup
   ```

   It creates the Pro and Team products and four prices with lookup keys
   (`engineeros_pro_month`, `engineeros_pro_year`, `engineeros_team_month`,
   `engineeros_team_year`). It is safe to run again: unchanged prices are
   left alone, and a price you changed in `plans.ts` gets a new Stripe price
   that takes over the lookup key, so existing subscribers keep theirs.

4. **Add the webhook** in Stripe → Developers → Webhooks:
   - Endpoint: `https://<your-domain>/api/billing/webhook`
   - Events: `checkout.session.completed`,
     `customer.subscription.created`, `customer.subscription.updated`,
     `customer.subscription.deleted`, `customer.subscription.paused`,
     `customer.subscription.resumed`, `invoice.paid`,
     `invoice.payment_failed`
   - Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

5. **Configure the customer portal** in Stripe → Settings → Billing →
   Customer portal: allow updating payment methods, viewing invoices and
   cancelling (at the end of the period). Optionally allow switching between
   the four prices.

6. **Turn plans on**: set `NEXT_PUBLIC_BILLING_ENFORCED=true` and redeploy.
   Until then the app runs with no limits and hides checkout.

7. Optional: turn on Stripe Tax and set `STRIPE_AUTOMATIC_TAX=true`.

## Rehearse before launch

With test keys (`sk_test_…`) and the Stripe CLI:

```bash
stripe listen --forward-to localhost:3000/api/billing/webhook
```

Then, signed in as a workspace owner:

1. Open `/pricing`, choose Pro (yearly) → you land on Settings → Plan &
   billing with Pro highlighted.
2. Upgrade → pay with `4242 4242 4242 4242` → you return to a "Welcome to
   Pro" banner, the sidebar badge reads PRO and the limits are raised.
3. Switch to Team monthly → the plan changes in place.
4. Manage billing → cancel → after the period ends (or with
   `stripe subscriptions cancel <id>`), the workspace returns to Free.
5. Use card `4000 0000 0000 0341` to see the failed-payment notice and the
   "Update card" button.

## Troubleshooting

| What you see | Why |
| --- | --- |
| "Checkout isn't set up: STRIPE_SECRET_KEY is missing" | A server secret is unset; the message names it. |
| "No Stripe price for pro/year" | `npm run stripe:setup` hasn't run against this Stripe account. |
| Paid, but still Free | The webhook isn't reaching the app or its secret is wrong; check Stripe → Webhooks → recent deliveries. |
| "plan changes go through billing" in logs | Something tried to set `workspaces.plan` from the browser. Use Stripe, or the service role for manual grants. |

To give someone a plan by hand (a friend, a comp), update their workspace
with the service role key; the trigger allows it, and the webhook leaves it
alone unless they later subscribe.
