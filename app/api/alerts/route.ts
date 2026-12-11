import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  createAlertRule,
  deleteAlertRule,
  getAlerts,
} from "@/lib/alerts-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user } = await getSessionUser();
  const alerts = await getAlerts(user?.id || "guest");
  return NextResponse.json({ alerts });
}

export async function POST(req: NextRequest) {
  try {
    const { user } = await getSessionUser();
    const body = await req.json();
    const ticker = String(body.ticker || "SPX").toUpperCase();
    const targetPrice = Number(body.targetPrice);
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      return NextResponse.json(
        { error: "Valid targetPrice is required" },
        { status: 400 }
      );
    }

    const condition =
      body.condition === "ABOVE" || body.condition === "BELOW"
        ? body.condition
        : "NEAR";
    const channel =
      body.channel === "DISCORD" || body.channel === "TELEGRAM"
        ? body.channel
        : "WEB";

    const rule = await createAlertRule({
      userId: user?.id || "guest",
      ticker,
      targetPrice,
      condition,
      channel,
      discordWebhookUrl:
        String(body.discordWebhookUrl || user?.discordWebhookUrl || "").trim() ||
        undefined,
      telegramBotToken:
        String(body.telegramBotToken || user?.telegramBotToken || "").trim() ||
        undefined,
      telegramChatId:
        String(body.telegramChatId || user?.telegramChatId || "").trim() ||
        undefined,
    });

    const alerts = await getAlerts(user?.id || "guest");
    return NextResponse.json({
      alert: rule,
      alerts,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create alert" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { user } = await getSessionUser();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Alert id required" }, { status: 400 });
  }
  await deleteAlertRule(id);
  const alerts = await getAlerts(user?.id || "guest");
  return NextResponse.json({ alerts });
}
