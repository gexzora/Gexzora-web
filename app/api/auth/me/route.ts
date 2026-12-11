import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, sanitizeUser } from "@/lib/auth";
import { upsertManagedUser } from "@/lib/config-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, plan, sessionValid, sessionError, authProvider } =
    await getSessionUser();
  return NextResponse.json({
    authenticated: Boolean(user && sessionValid),
    user: user ? sanitizeUser(user) : null,
    plan,
    sessionValid,
    sessionError,
    authProvider,
  });
}

export async function PATCH(req: NextRequest) {
  const { user, sessionValid } = await getSessionUser();
  if (!user || !sessionValid) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = await req.json();
  const updated = {
    ...user,
    discordWebhookUrl:
      body.discordWebhookUrl !== undefined
        ? String(body.discordWebhookUrl).trim()
        : user.discordWebhookUrl,
    telegramBotToken:
      body.telegramBotToken !== undefined
        ? String(body.telegramBotToken).trim()
        : user.telegramBotToken,
    telegramChatId:
      body.telegramChatId !== undefined
        ? String(body.telegramChatId).trim()
        : user.telegramChatId,
  };
  await upsertManagedUser(updated);
  return NextResponse.json({ user: sanitizeUser(updated) });
}
