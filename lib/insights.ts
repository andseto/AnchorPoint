// Plain calculations for the overview: spendable cash, things to look at, and goal pace. No I/O.
import type { Goal, Snapshot } from "./data";

const DAY = 86400_000;
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** What a dated goal needs each month to finish on time. */
export function monthlyNeed(target: number, have: number, date: string | null, today: string) {
  const left = Math.max(0, target - have);
  if (!left || !date) return 0;
  return Math.ceil(left / Math.max(1, Math.round(days(today, date) / 30.44)));
}

/** Cash less the bills still due this month and this month's share of savings goals. */
export function safeToSpend(cash: number, bills: { cents: number; due: { date: string } }[], goals: (Goal & { have: number })[], today: string) {
  const due = bills.filter((b) => b.due.date.startsWith(today.slice(0, 7)));
  const owed = due.reduce((a, b) => a + b.cents, 0);
  // Only savings come out of cash; net worth and investment goals are not money to set aside from it.
  const saving = goals.filter((g) => g.source === "cash" || g.source === "manual").reduce((a, g) => a + monthlyNeed(g.target_cents, g.have, g.target_date, today), 0);
  const safe = cash - owed - saving;
  const [y, m, d] = today.split("-").map(Number);
  const daysLeft = new Date(Date.UTC(y, m, 0)).getUTCDate() - d + 1;
  return { safe, owed, bills: due.length, saving, daysLeft, perDay: Math.max(0, Math.floor(safe / daysLeft)) };
}

export type Alert = { id: string; kind: "budget" | "card" | "bill" | "charge"; title: string; detail: string; cents: number; urgent: boolean };

export function alerts(input: {
  today: string;
  bills: { id: string; name: string; cents: number; due: { inDays: number } }[];
  budgets: { id: string; category: string; limit_cents: number; spent: number }[];
  cards: { id: string; name: string; cents: number; limit?: number }[];
  spending: { id: string; name: string; category: string; date: string; cents: number }[];
}): Alert[] {
  const list: Alert[] = [];
  for (const b of input.budgets) {
    const pct = Math.round((b.spent / b.limit_cents) * 100);
    if (pct >= 80) list.push({ id: b.id, kind: "budget", title: `${b.category} budget`, detail: b.spent > b.limit_cents ? "Over the limit by" : `${pct}% used, remaining`, cents: Math.abs(b.limit_cents - b.spent), urgent: b.spent > b.limit_cents });
  }
  for (const c of input.cards) {
    if (c.limit && c.cents / c.limit > 0.3) list.push({ id: c.id, kind: "card", title: c.name, detail: `${Math.round((c.cents / c.limit) * 100)}% of the credit limit used`, cents: c.cents, urgent: c.cents / c.limit > 0.7 });
  }
  for (const b of input.bills) {
    if (b.due.inDays <= 7) list.push({ id: b.id, kind: "bill", title: b.name, detail: b.due.inDays === 0 ? "Due today" : `Due in ${b.due.inDays} ${b.due.inDays === 1 ? "day" : "days"}`, cents: b.cents, urgent: b.due.inDays <= 2 });
  }
  // Unusual means at least $200 and three times the typical purchase. Rent and loans are expected to be large.
  const sizes = input.spending.map((t) => t.cents).sort((a, b) => a - b);
  const floor = Math.max(20000, (sizes[Math.floor(sizes.length / 2)] ?? 0) * 3);
  input.spending
    .filter((t) => t.cents >= floor && !/rent|loan/i.test(t.category) && days(t.date, input.today) <= 14)
    .sort((a, b) => b.cents - a.cents)
    .slice(0, 3)
    .forEach((t) => list.push({ id: t.id, kind: "charge", title: t.name, detail: "Larger than usual", cents: t.cents, urgent: false }));
  return list.sort((a, b) => Number(b.urgent) - Number(a.urgent));
}

export type Forecast = { text: string; status: "On track" | "Behind" | "" };

/** When a goal would be reached if the last 90 days of saved history continue. Null once it is reached. */
export function forecast(goal: Goal, have: number, history: Snapshot[], today: string): Forecast | null {
  const left = goal.target_cents - have;
  if (left <= 0) return null;
  if (goal.source === "manual") return { text: "Entered by hand", status: "" };
  const recent = history.filter((h) => days(h.date, today) <= 90);
  if (recent.length < 2 || days(recent[0].date, recent[recent.length - 1].date) < 14) return { text: "Needs 2 weeks of history", status: "" };
  const points = recent.map((h) => ({ x: days(recent[0].date, h.date), y: goal.source === "cash" ? h.cash : goal.source === "investments" ? h.investments : h.cash + h.investments + h.assets - h.debt }));
  // The best-fit line, so one unusual day does not swing the estimate.
  const mx = points.reduce((a, p) => a + p.x, 0) / points.length, my = points.reduce((a, p) => a + p.y, 0) / points.length;
  const rate = points.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / points.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  const behind = goal.target_date ? "Behind" : "";
  if (!(rate > 0)) return { text: "Not growing", status: behind };
  const wait = Math.ceil(left / rate);
  if (wait > 18250) return { text: "50+ years", status: behind };
  const eta = new Date(Date.parse(today) + wait * DAY);
  const text = eta.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  return { text, status: !goal.target_date ? "" : eta.toISOString().slice(0, 10) <= goal.target_date ? "On track" : "Behind" };
}
