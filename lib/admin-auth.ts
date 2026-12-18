import { timingSafeEqual } from "crypto";

/**
 * Admin check for the support inbox (customer data lives here, so it is stricter
 * than the older admin routes): ADMIN_SECRET must be set and must not be the
 * well-known default.
 */
export function checkAdmin(req: Request): { ok: true } | { ok: false; status: number; error: string } {
  const expected = process.env.ADMIN_SECRET || "";
  if (!expected || expected === "admin123" || expected.length < 8) {
    return {
      ok: false,
      status: 503,
      error: "Set a strong ADMIN_SECRET (8+ characters, not admin123) in .env.local to use the support inbox.",
    };
  }
  const given = req.headers.get("x-admin-secret") || "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true };
}
