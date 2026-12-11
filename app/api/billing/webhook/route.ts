import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  appendAuditLog,
  getAdminConfig,
  getManagedUsers,
  upsertManagedUser,
} from "@/lib/config-store";

function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string
): boolean {
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => kv.split("="))
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;
  const signedPayload = `${timestamp}.${payload}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const sigHeader = req.headers.get("stripe-signature") || "";

    if (webhookSecret) {
      if (!verifyStripeSignature(rawBody, sigHeader, webhookSecret)) {
        return NextResponse.json(
          { error: "Invalid Stripe signature" },
          { status: 400 }
        );
      }
      const event = JSON.parse(rawBody);
      if (event.type === "checkout.session.completed") {
        const meta = event.data?.object?.metadata || {};
        const userId = meta.userId;
        const planId = meta.planId;
        if (userId && planId) {
          const users = await getManagedUsers();
          const target = users.find((u) => u.id === userId);
          if (target) {
            await upsertManagedUser({
              ...target,
              planId,
              stripeCustomerId:
                event.data?.object?.customer || target.stripeCustomerId,
            });
          }
          await appendAuditLog(
            "STRIPE",
            "SUBSCRIPTION_ACTIVE",
            `Upgraded user ${userId} to ${planId}`
          );
        }
      }
      return NextResponse.json({ received: true });
    }

    const body = JSON.parse(rawBody || "{}");
    if (body.devConfirm === true) {
      const cfg = await getAdminConfig();
      const targetPlan = cfg.plans.find((p) => p.id === body.planId);
      if (!targetPlan) {
        return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
      }

      const { user, sessionValid } = await getSessionUser();
      if (user && sessionValid) {
        await upsertManagedUser({
          ...user,
          planId: targetPlan.id,
        });
        await appendAuditLog(
          "BILLING_DEV",
          "PLAN_SWITCH",
          `${user.email} switched to ${targetPlan.id} (Dev Checkout)`
        );
        return NextResponse.json({ ok: true, plan: targetPlan });
      }

      // Guest open-access mode: save preview plan directly in a cookie without requiring login
      await appendAuditLog(
        "BILLING_DEV",
        "GUEST_PLAN_PREVIEW",
        `Guest switched preview tier to ${targetPlan.id}`
      );
      const res = NextResponse.json({
        ok: true,
        guestMode: true,
        plan: targetPlan,
      });
      res.cookies.set("gexzora_guest_plan", targetPlan.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET not configured" },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook error" },
      { status: 500 }
    );
  }
}
