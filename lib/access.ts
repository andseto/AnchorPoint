// The single rule for who gets in. Used by proxy.ts, pages, server actions and (later) API routes.
const MAX_SESSION_SECONDS = 7 * 24 * 60 * 60;

export type Access = "denied" | "needs-mfa" | "ok";

type Claims = {
  email?: string;
  aal?: string;
  amr?: ({ method: string; timestamp: number } | string)[];
};

export function isAllowedEmail(email: string | undefined | null): boolean {
  const allowed = process.env.ALLOWED_EMAIL?.trim().toLowerCase();
  return !!allowed && email?.trim().toLowerCase() === allowed;
}

/** `claims` must come from a verified token (supabase.auth.getClaims). Fails closed. */
export function accessFor(claims: Claims | undefined | null, now = Date.now() / 1000): Access {
  if (!claims || !isAllowedEmail(claims.email)) return "denied";
  // Sessions expire a fixed time after the password was entered, however often the token refreshes.
  const signedInAt = claims.amr?.flatMap((m) => (typeof m === "object" && m.method === "password" ? [m.timestamp] : []))[0];
  if (!signedInAt || now - signedInAt > MAX_SESSION_SECONDS) return "denied";
  return claims.aal === "aal2" ? "ok" : "needs-mfa";
}
