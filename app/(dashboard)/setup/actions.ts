"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { seal } from "@/lib/crypto";
import { loadMoney, recordSnapshot } from "@/lib/data";
import { liveBalances, type SyncLine } from "@/lib/finance";
import type { Provider } from "@/lib/keys";
import { checkPlaid, checkSnaptrade, type Check } from "@/lib/providers";
import { allowAttempt } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type KeyState = { error?: string };

// Only field names and fixed messages go back to the browser. Keys are never echoed or logged.
async function save(provider: Provider, form: FormData, check: (id: string, secret: string) => Promise<Check>, extra: object): Promise<KeyState> {
  await requireUser();
  if (!(await allowAttempt(`keys-${provider}`, 10))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const clientId = String(form.get("clientId") ?? "").trim();
  const secret = String(form.get("secret") ?? "").trim();
  const valid = /^[\w.+=\/-]{8,200}$/;
  if (!valid.test(clientId) || !valid.test(secret)) return { error: "Paste both values exactly as the provider shows them." };
  if (form.get("accept") !== "on") return { error: "Tick the box to continue." };

  const result = await check(clientId, secret);
  if (!result.ok) return { error: result.error };

  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return { error: "Your session ended. Log in again." };
  let box: string;
  try {
    box = seal(JSON.stringify({ clientId, secret, ...extra }), `${user.user.id}:${provider}`);
  } catch {
    return { error: "The site is missing its encryption key, so nothing was saved." };
  }
  const { error } = await supabase.from("api_keys").upsert({
    user_id: user.user.id,
    provider,
    client_id_hint: clientId.slice(-4),
    secret_box: box,
    verified_at: new Date().toISOString(),
  });
  if (error) return { error: "Your keys work, but they could not be saved. The database may not be set up yet." };
  revalidatePath("/", "layout");
  return {};
}

export async function savePlaid(_: KeyState, form: FormData): Promise<KeyState> {
  const env = form.get("env") === "production" ? "production" : "sandbox";
  return save("plaid", form, (id, secret) => checkPlaid(id, secret, env), { env });
}

export async function saveSnaptrade(_: KeyState, form: FormData): Promise<KeyState> {
  return save("snaptrade", form, checkSnaptrade, {});
}

export async function removeKey(form: FormData) {
  await requireUser();
  const provider = form.get("provider") === "plaid" ? "plaid" : "snaptrade";
  const supabase = await createClient();
  const { error } = await supabase.from("api_keys").delete().eq("provider", provider);
  if (error) throw new Error("Could not remove the keys");
  revalidatePath("/", "layout");
}

export type SyncState = { error?: string; at?: string; lines?: SyncLine[] };

/** Reads every connection again and saves today's totals. Read-only at both providers. */
export async function resync(): Promise<SyncState> {
  await requireUser();
  if (!(await allowAttempt("sync", 3, 10 * 60 * 1000))) return { error: "You have refreshed a few times already. Try again in 10 minutes." };
  try {
    const lines = await liveBalances();
    const { finance, worth, missing } = await loadMoney();
    await recordSnapshot(finance, worth, missing);
    if (finance.hasSnaptrade) {
      const count = finance.brokerage.length;
      lines.push(count ? { name: "SnapTrade", ok: true, text: `Read ${count} ${count === 1 ? "account" : "accounts"} and ${finance.holdings.filter((h) => !h.ownId).length} holdings.` } : { name: "SnapTrade", ok: false, text: "No brokerage accounts came back." });
    }
    for (const text of finance.errors) lines.push({ name: "Problem", ok: false, text });
    revalidatePath("/", "layout");
    return { at: new Date().toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", timeZoneName: "short" }), lines };
  } catch {
    return { error: "The refresh did not finish. Try again." };
  }
}
