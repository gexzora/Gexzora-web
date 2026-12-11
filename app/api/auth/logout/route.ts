import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getSessionUser,
  SESSION_COOKIE_NAME,
  SUPABASE_ACCESS_COOKIE,
  verifySessionToken,
} from "@/lib/auth";
import { upsertManagedUser } from "@/lib/config-store";

export async function POST() {
  const { user } = await getSessionUser();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const parsed = verifySessionToken(token);

  if (user && parsed) {
    const sids = (user.sessionIds || []).filter((id) => id !== parsed.sid);
    await upsertManagedUser({
      ...user,
      sessionIds: sids,
      activeSessions: sids.length,
    });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  res.cookies.delete(SUPABASE_ACCESS_COOKIE);
  return res;
}
