// Server only. Read-only calls that check whether a user's keys work. Hosts are fixed here,
// never taken from user input. Nothing in this file may log a key.
import { createHmac } from "node:crypto";

export type PlaidEnv = "sandbox" | "production";
export type Check = { ok: true } | { ok: false; error: string };

const UNREACHABLE = "could not be reached. Try again in a minute.";

export async function checkPlaid(clientId: string, secret: string, env: PlaidEnv): Promise<Check> {
  const host = env === "production" ? "https://production.plaid.com" : "https://sandbox.plaid.com";
  try {
    const res = await fetch(`${host}/institutions/get`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId, secret, count: 1, offset: 0, country_codes: ["US"] }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { ok: true };
    if (res.status >= 500) return { ok: false, error: `Plaid ${UNREACHABLE}` };
    return { ok: false, error: `Plaid rejected these keys. Check that the secret is the ${env} one.` };
  } catch {
    return { ok: false, error: `Plaid ${UNREACHABLE}` };
  }
}

export function snaptradeSignature(path: string, query: string, consumerKey: string): string {
  // Keys are already in the alphabetical order SnapTrade requires.
  const payload = JSON.stringify({ content: null, path, query });
  return createHmac("sha256", consumerKey).update(payload).digest("base64");
}

export async function checkSnaptrade(clientId: string, consumerKey: string): Promise<Check> {
  const path = "/snapTrade/partners";
  const query = new URLSearchParams({ clientId, timestamp: String(Math.floor(Date.now() / 1000)) }).toString();
  try {
    const res = await fetch(`https://api.snaptrade.com${path}?${query}`, {
      headers: { Signature: snaptradeSignature(path, query, consumerKey) },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { ok: true };
    if (res.status >= 500) return { ok: false, error: `SnapTrade ${UNREACHABLE}` };
    return { ok: false, error: "SnapTrade rejected these keys. Copy both values again." };
  } catch {
    return { ok: false, error: `SnapTrade ${UNREACHABLE}` };
  }
}
