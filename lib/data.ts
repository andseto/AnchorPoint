// Rows owned by the signed-in user. Row level security does the filtering.
import "server-only";
import { shiftMonth, today } from "./format";
import { loadFinance, netWorth, type Finance, type Holding, type Txn } from "./finance";
import { loadOwnHoldings } from "./plan";
import { createClient } from "./supabase/server";

export type Goal = { id: string; title: string; target_cents: number; source: "networth" | "cash" | "investments" | "manual"; current_cents: number; target_date: string | null; image: string };
export type Manual = { id: string; name: string; kind: "cash" | "investment" | "asset" | "debt"; cents: number };
export type Snapshot = { date: string; cash: number; investments: number; assets: number; debt: number };

/** Connected accounts, manual accounts and (when a month is given) that month plus `back` months before it. */
export async function loadMoney(month?: string, back = 1) {
  const supabase = await createClient();
  const range = month ? { start: `${shiftMonth(month, -back)}-01`, end: `${shiftMonth(month, 1)}-01` } : undefined;
  const [finance, manual, entries, own] = await Promise.all([
    loadFinance(range),
    supabase.from("manual_accounts").select("id, name, kind, cents").order("name"),
    range ? supabase.from("entries").select("id, date, name, category, cents").gte("date", range.start).lt("date", range.end) : Promise.resolve({ data: [], error: null }),
    loadOwnHoldings(),
  ]);
  const missing = Boolean(manual.error || entries.error || own.failed);
  const holdings: Holding[] = [
    ...finance.holdings,
    ...own.rows.map((h) => ({ id: h.id, ownId: h.id, symbol: h.symbol, name: h.name, units: Number(h.units), cents: Math.round(Number(h.units) * h.price_cents), cost: h.cost_cents ? Math.round(Number(h.units) * h.cost_cents) : null })),
  ].sort((a, b) => b.cents - a.cents);
  const manualRows = (manual.data ?? []) as Manual[];
  const txns: Txn[] = [
    ...finance.txns,
    ...((entries.data ?? []) as Omit<Txn, "pending" | "manual">[]).map((e) => ({ ...e, pending: false, manual: true })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const counted = [...manualRows, ...holdings.filter((h) => h.ownId).map((h) => ({ kind: "investment", cents: h.cents }))];
  return { finance, manual: manualRows, txns, missing, holdings, own: own.rows, holdingsReady: own.ready, worth: netWorth(finance, counted) };
}

/** Stores today's totals, but never from a partial load, which would put a false dip in the chart. */
export async function recordSnapshot(finance: Finance, worth: ReturnType<typeof netWorth>, missing: boolean) {
  if (missing || finance.partial || !worth.count) return;
  const supabase = await createClient();
  const { cash, investments, assets, debt } = worth;
  await supabase.from("net_worth_daily").upsert({ date: today(), cash, investments, assets, debt }, { onConflict: "user_id,date" });
}

export async function loadHistory(): Promise<Snapshot[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("net_worth_daily").select("date, cash, investments, assets, debt").order("date", { ascending: false }).limit(1000);
  return ((data ?? []) as Snapshot[]).reverse();
}

export async function loadGoals(): Promise<Goal[]> {
  const supabase = await createClient();
  const columns = "id, title, target_cents, source, current_cents, target_date";
  const full = await supabase.from("goals").select(`${columns}, image`).order("created_at");
  if (!full.error) return full.data as Goal[];
  // The photo column is added by supabase/goal-photos.sql; goals still show without it.
  const basic = await supabase.from("goals").select(columns).order("created_at");
  return (basic.data ?? []).map((g) => ({ ...g, image: "" })) as Goal[];
}

/** Money out, excluding transfers between the user's own accounts and card or loan payments. */
export const isSpend = (t: Txn) => t.cents > 0 && !/transfer|loan payments/i.test(t.category);
export const isIncome = (t: Txn) => t.cents < 0 && !/transfer|loan payments/i.test(t.category);
