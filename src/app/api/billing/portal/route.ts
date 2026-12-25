import { NextResponse, type NextRequest } from "next/server";

import { checkoutReadiness, getAdmin, getStripe, readBilling } from "@/lib/billing/server";
import { appOrigin } from "@/lib/app-url";
import { log } from "@/lib/logger";
import { requireWorkspace } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

/** Stripe's hosted page for invoices, card changes and cancelling. */
export async function POST(request: NextRequest) {
  const readiness = checkoutReadiness();
  if (!readiness.ready) return NextResponse.json({ error: "unavailable", message: readiness.reason }, { status: 503 });

  const auth = await requireWorkspace();
  if (auth.error) return auth.error;

  try {
    const stored = await readBilling(getAdmin()!, auth.user.id);
    if (!stored) {
      return NextResponse.json({ error: "no-customer", message: "You don't have a subscription yet." }, { status: 404 });
    }
    const portal = await getStripe()!.billingPortal.sessions.create({
      customer: stored.stripe_customer_id,
      return_url: `${appOrigin() ?? request.nextUrl.origin}/settings?section=billing`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (err) {
    log("error", "billing: portal failed", { message: (err as Error).message });
    return NextResponse.json({ error: "stripe", message: "Couldn't open billing right now. Try again in a moment." }, { status: 502 });
  }
}
