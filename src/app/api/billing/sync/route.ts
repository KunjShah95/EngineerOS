import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { checkoutReadiness, getAdmin, getStripe, syncSubscriptionById } from "@/lib/billing/server";
import { log } from "@/lib/logger";
import { requireWorkspace } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

const body = z.object({ session_id: z.string().regex(/^cs_[A-Za-z0-9_]+$/) });

/**
 * Called when Checkout sends the buyer back. Applies the subscription straight
 * away so the new plan shows on arrival, instead of whenever the webhook lands
 * (and still works if the webhook is misconfigured). Only the buyer can sync
 * their own session.
 */
export async function POST(request: NextRequest) {
  const readiness = checkoutReadiness();
  if (!readiness.ready) return NextResponse.json({ error: "unavailable", message: readiness.reason }, { status: 503 });

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const auth = await requireWorkspace();
  if (auth.error) return auth.error;

  try {
    const stripe = getStripe()!;
    const session = await stripe.checkout.sessions.retrieve(parsed.data.session_id);
    if (session.client_reference_id !== auth.user.id) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    if (session.status !== "complete" || !session.subscription) {
      return NextResponse.json({ status: session.status ?? "open", plan: null });
    }
    const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
    const applied = await syncSubscriptionById(stripe, getAdmin()!, subId);
    return NextResponse.json({ status: "complete", plan: applied?.plan ?? null });
  } catch (err) {
    log("error", "billing: sync failed", { message: (err as Error).message });
    return NextResponse.json({ error: "stripe", message: "Payment received; your plan will update in a moment." }, { status: 502 });
  }
}
