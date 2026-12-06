// Budgets, bills and hand-entered holdings. Row level security limits every query to the signed-in user.
import "server-only";
import { createClient } from "./supabase/server";

export type Budget = { id: string; category: string; limit_cents: number };
export type Bill = { id: string; name: string; cents: number; day: number };
export type OwnHolding = { id: string; symbol: string; name: string; units: number; price_cents: number; cost_cents: number };

/** `ready` is false until supabase/finance.sql has been run. */
async function rows<T>(table: "budgets" | "bills" | "holdings", columns: string, order: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).select(columns).order(order);
  const absent = error?.code === "PGRST205" || error?.code === "42P01";
  return { rows: (data ?? []) as T[], ready: !absent, failed: Boolean(error) && !absent };
}

export const loadBudgets = () => rows<Budget>("budgets", "id, category, limit_cents", "category");
export const loadBills = () => rows<Bill>("bills", "id, name, cents, day", "day");
export const loadOwnHoldings = () => rows<OwnHolding>("holdings", "id, symbol, name, units, price_cents, cost_cents", "symbol");

/** Next due date for a monthly bill, using the last day of shorter months. */
export function nextDue(day: number, today: string) {
  const [y, m, d] = today.split("-").map(Number);
  const on = (month: number) => Date.UTC(y, month, Math.min(day, new Date(Date.UTC(y, month + 1, 0)).getUTCDate()));
  const now = Date.UTC(y, m - 1, d);
  const due = on(m - 1) >= now ? on(m - 1) : on(m);
  return { date: new Date(due).toISOString().slice(0, 10), inDays: Math.round((due - now) / 86400_000) };
}
