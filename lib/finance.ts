// Server only. Reads balances and activity with the signed-in user's own keys. Read-only endpoints only.
import "server-only";
import { open } from "./crypto";
import { snaptradeSignature, type PlaidEnv } from "./providers";
import { createClient } from "./supabase/server";

export type Bank = { itemId: string; name: string; error?: string; accounts: Row[] };
export type Row = { id: string; name: string; detail: string; cents: number; debt: boolean; investment: boolean; limit?: number };
export type Txn = { id: string; date: string; name: string; category: string; cents: number; pending: boolean; manual?: boolean };
export type Holding = { id: string; symbol: string; name: string; units: number; cents: number; cost: number | null; ownId?: string };
export type Finance = { hasPlaid: boolean; hasSnaptrade: boolean; banks: Bank[]; brokerage: Row[]; holdings: Holding[]; txns: Txn[]; errors: string[]; partial: boolean };
type Range = { start: string; end: string };

type PlaidKeys = { clientId: string; secret: string; env: PlaidEnv };
const cents = (n: unknown) => Math.round((Number(n) || 0) * 100);

async function unseal<T>(provider: "plaid" | "snaptrade"): Promise<{ keys: T; userId: string } | null> {
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return null;
  const { data } = await supabase.from("api_keys").select("secret_box").eq("provider", provider).maybeSingle();
  return data ? { keys: JSON.parse(open(data.secret_box, `${user.user.id}:${provider}`)) as T, userId: user.user.id } : null;
}

export const plaidKeys = () => unseal<PlaidKeys>("plaid");

export async function plaid<T>(keys: PlaidKeys, path: "/link/token/create" | "/item/public_token/exchange" | "/accounts/get" | "/accounts/balance/get" | "/transactions/get" | "/item/remove", body: object, timeout = 15_000): Promise<T> {
  const res = await fetch(`https://${keys.env === "production" ? "production" : "sandbox"}.plaid.com${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: keys.clientId, secret: keys.secret, ...body }),
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
  });
  const json = await res.json();
  // Only Plaid's error code is surfaced; request bodies hold secrets and are never logged.
  if (!res.ok) throw new Error(String(json.error_code ?? res.status));
  return json as T;
}

async function snaptrade<T>(keys: { clientId: string; secret: string }, path: string): Promise<T> {
  const query = new URLSearchParams({ clientId: keys.clientId, timestamp: String(Math.floor(Date.now() / 1000)) }).toString();
  const res = await fetch(`https://api.snaptrade.com${path}?${query}`, { headers: { Signature: snaptradeSignature(path, query, keys.secret) }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as T;
}

type PlaidAccount = { account_id: string; name: string; mask: string | null; type: string; subtype: string | null; balances: { current: number | null; limit?: number | null } };
type PlaidTxn = { transaction_id: string; date: string; name: string; merchant_name?: string | null; amount: number; pending: boolean; personal_finance_category?: { primary: string } | null };

async function loadBanks(out: Finance, range?: Range) {
  const found = await plaidKeys();
  if (!found) return;
  out.hasPlaid = true;
  const supabase = await createClient();
  const { data: items, error } = await supabase.from("plaid_items").select("item_id, institution_name, token_box");
  if (error) throw new Error("Bank storage is not set up. Run supabase/setup.sql.");
  out.banks = await Promise.all((items ?? []).map(async (item): Promise<Bank> => {
    const bank: Bank = { itemId: item.item_id, name: item.institution_name, accounts: [] };
    try {
      const access_token = open(item.token_box, `${found.userId}:item:${item.item_id}`);
      const { accounts } = await plaid<{ accounts: PlaidAccount[] }>(found.keys, "/accounts/get", { access_token });
      bank.accounts = accounts.map((a) => ({ id: a.account_id, name: a.name, detail: [a.subtype, a.mask && `••${a.mask.slice(-4)}`].filter(Boolean).join(" "), cents: cents(a.balances.current), debt: a.type === "credit" || a.type === "loan", investment: a.type === "investment", limit: a.type === "credit" && a.balances.limit ? cents(a.balances.limit) : undefined }));
      if (!range) return bank;
      try {
        const last = new Date(Date.parse(range.end) - 86400_000).toISOString().slice(0, 10);
        for (let offset = 0; offset < 2000; offset += 500) {
          const t = await plaid<{ transactions: PlaidTxn[]; total_transactions: number }>(found.keys, "/transactions/get", { access_token, start_date: range.start, end_date: last, options: { count: 500, offset } });
          out.txns.push(...t.transactions.map((x) => ({ id: x.transaction_id, date: x.date, name: x.merchant_name || x.name, category: (x.personal_finance_category?.primary ?? "OTHER").replaceAll("_", " ").toLowerCase(), cents: cents(x.amount), pending: x.pending })));
          if (offset + 500 >= t.total_transactions) break;
        }
      } catch (e) {
        bank.error = (e as Error).message === "PRODUCT_NOT_READY" ? "Transactions are still loading. Refresh in a minute." : "Transactions are unavailable.";
      }
    } catch (e) {
      out.partial = true;
      bank.error = (e as Error).message === "ITEM_LOGIN_REQUIRED" ? "This login expired. Remove the bank and connect it again." : "Could not load this bank.";
    }
    return bank;
  }));
}

type StAccount = { id: string; name?: string; display_name?: string; institution_name?: string; number?: string; masked_account_number?: string; balance?: { total?: { amount?: number | string } }; net_value?: { amount?: number | string } };
type StPosition = { instrument?: { symbol?: string; raw_symbol?: string; description?: string }; units?: string; price?: string; cost_basis?: string };

async function loadBrokerage(out: Finance) {
  const found = await unseal<{ clientId: string; secret: string }>("snaptrade");
  if (!found) return;
  out.hasSnaptrade = true;
  const res = await snaptrade<{ results?: StAccount[] } | StAccount[]>(found.keys, "/accounts/all").catch(() => { throw new Error("Could not load SnapTrade accounts."); });
  const accounts = (Array.isArray(res) ? res : (res.results ?? [])).filter((a) => a.id);
  for (const a of accounts) {
    const number = a.number ?? a.masked_account_number ?? "";
    out.brokerage.push({ id: a.id, name: a.name ?? a.display_name ?? "Brokerage account", detail: [a.institution_name, number && `••${number.slice(-4)}`].filter(Boolean).join(" "), cents: cents(a.balance?.total?.amount ?? a.net_value?.amount), debt: false, investment: true });
    try {
      const p = await snaptrade<{ results?: StPosition[] }>(found.keys, `/accounts/${encodeURIComponent(a.id)}/positions/all`);
      out.holdings.push(...(p.results ?? []).map((h, i) => ({ id: `${a.id}-${i}`, symbol: h.instrument?.symbol ?? h.instrument?.raw_symbol ?? "—", name: h.instrument?.description ?? "", units: Number(h.units) || 0, cents: cents((Number(h.units) || 0) * (Number(h.price) || 0)), cost: h.cost_basis ? cents((Number(h.units) || 0) * Number(h.cost_basis)) : null })));
    } catch {
      out.errors.push(`Holdings for ${a.name ?? "one account"} are unavailable.`);
    }
  }
}

export type SyncLine = { name: string; ok: boolean; text: string };

/** Asks each connected bank for current balances instead of Plaid's saved copy. Plaid bills this per call in Production. */
export async function liveBalances(): Promise<SyncLine[]> {
  const found = await plaidKeys();
  if (!found) return [];
  const supabase = await createClient();
  const { data: items, error } = await supabase.from("plaid_items").select("item_id, institution_name, token_box");
  if (error) return [{ name: "Banks", ok: false, text: "Bank storage could not be read." }];
  // Some Capital One and Apple Card logins require the oldest acceptable balance date. Other banks ignore it.
  const oldest = new Date(Date.now() - 7 * 86400_000).toISOString().replace(/.d+Z$/, "Z");
  return Promise.all((items ?? []).map(async (item): Promise<SyncLine> => {
    try {
      const access_token = open(item.token_box, `${found.userId}:item:${item.item_id}`);
      const { accounts } = await plaid<{ accounts: PlaidAccount[] }>(found.keys, "/accounts/balance/get", { access_token, options: { min_last_updated_datetime: oldest } }, 40_000);
      return { name: item.institution_name, ok: true, text: `Current balances received for ${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}.` };
    } catch (e) {
      const code = (e as Error).message;
      const text = code === "ITEM_LOGIN_REQUIRED" ? "This login expired. Remove the bank on Accounts and connect it again." : /^[A-Z_]+$/.test(code) ? `Plaid could not refresh this bank (${code}).` : "The bank did not answer in time.";
      return { name: item.institution_name, ok: false, text };
    }
  }));
}

export async function loadFinance(range?: Range): Promise<Finance> {
  const out: Finance = { hasPlaid: false, hasSnaptrade: false, banks: [], brokerage: [], holdings: [], txns: [], errors: [], partial: false };
  for (const r of await Promise.allSettled([loadBanks(out, range), loadBrokerage(out)])) {
    if (r.status === "rejected") out.partial = true;
    if (r.status === "rejected") out.errors.push(r.reason instanceof Error && r.reason.message.endsWith(".") ? r.reason.message : "Saved keys could not be read. Remove them in Setup and add them again.");
  }
  out.txns.sort((a, b) => b.date.localeCompare(a.date));
  out.holdings.sort((a, b) => b.cents - a.cents);
  return out;
}

export function netWorth(f: Finance, manual: { kind: string; cents: number }[] = []) {
  const rows = [...f.banks.flatMap((b) => b.accounts), ...f.brokerage];
  const add = (list: { cents: number }[]) => list.reduce((a, r) => a + r.cents, 0);
  const of = (kind: string) => add(manual.filter((m) => m.kind === kind));
  const cash = add(rows.filter((r) => !r.debt && !r.investment)) + of("cash");
  const investments = add(rows.filter((r) => r.investment)) + of("investment");
  const assets = of("asset");
  const debt = add(rows.filter((r) => r.debt)) + of("debt");
  return { cash, investments, assets, debt, total: cash + investments + assets - debt, count: rows.length + manual.length };
}
