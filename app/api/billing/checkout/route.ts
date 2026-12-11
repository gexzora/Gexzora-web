import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getAdminConfig } from "@/lib/config-store";

export async function POST(req: NextRequest) {
  try {
    const { user, sessionValid } = await getSessionUser();
    const body = await req.json();
    const planId = String(body.planId || "pro");
    const billing = body.billing === "annual" ? "annual" : "monthly";

    const cfg = await getAdminConfig();
    const plan = cfg.plans.find((p) => p.id === planId);
    if (!plan) {
      return NextResponse.json({ error: "Unknown plan" }, { status: 404 });
    }

    const origin = req.headers.get("origin") || "http://localhost:3050";
    const stripeKey = process.env.STRIPE_SECRET_KEY;

    if (stripeKey && plan.priceMonthly > 0) {
      const unitAmount =
        billing === "annual"
          ? Math.round(plan.priceMonthly * 0.8 * 12 * 100)
          : Math.round(plan.priceMonthly * 100);

      const form = new URLSearchParams();
      form.append("mode", "subscription");
      form.append(
        "success_url",
        `${origin}/billing?status=success&plan=${plan.id}`
      );
      form.append("cancel_url", `${origin}/billing?status=cancelled`);
      if (user?.email && sessionValid) {
        form.append("customer_email", user.email);
        form.append("metadata[userId]", user.id);
      }
      form.append("metadata[planId]", plan.id);
      form.append("line_items[0][price_data][currency]", "usd");
      form.append("line_items[0][price_data][unit_amount]", String(unitAmount));
      form.append(
        "line_items[0][price_data][recurring][interval]",
        billing === "annual" ? "year" : "month"
      );
      form.append(
        "line_items[0][price_data][product_data][name]",
        `GEXZORA ${plan.name}`
      );
      form.append("line_items[0][quantity]", "1");

      const stripeRes = await fetch(
        "https://api.stripe.com/v1/checkout/sessions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        }
      );

      const session = await stripeRes.json();
      if (!stripeRes.ok) {
        return NextResponse.json(
          { error: session?.error?.message || "Stripe session failed" },
          { status: 500 }
        );
      }

      return NextResponse.json({ mode: "STRIPE_LIVE", url: session.url });
    }

    // Open-access Sandbox Checkout (works immediately with or without sign-in)
    return NextResponse.json({
      mode: "DEV_SIMULATED",
      url: `/billing?plan=${encodeURIComponent(plan.id)}&billing=${billing}&status=dev_checkout`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed" },
      { status: 500 }
    );
  }
}
