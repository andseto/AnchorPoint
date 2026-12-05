// Shapes match the original AnchorPoint journal, so existing data loads unchanged.
export type Trade = { id: string; date: string; ticker: string; dir: "LONG" | "SHORT"; pnl: number; r: number | null; setup: string; note: string; img: string; accounts: string[] };
export type Account = { id: string; name: string; short: string; size: number; color: string };
export type Entry = { id: string; type: "payout" | "expense"; date: string; amount: number; category: string; note: string };
export type Goal = { id: string; category: string; title: string; target: number; source: "netpayouts" | "balance" | "pnl" | "manual"; current: number; img: string };
export type Journal = { userName: string; startingCapital: number; trades: Trade[]; accounts: Account[]; ledger: Entry[]; goals: Goal[]; dayNotes: Record<string, string>; scope: string[] };

export const COLLECTIONS = ["trades", "accounts", "ledger", "goals"] as const;
export type Collection = (typeof COLLECTIONS)[number];
export type Op =
  | { type: "upsert"; collection: Collection; item: { id: string } }
  | { type: "remove"; collection: Collection; id: string }
  | { type: "note"; date: string; text: string }
  | { type: "profile"; userName: string; startingCapital: number };

export function normalize(raw: unknown): Journal {
  const d = (raw ?? {}) as Partial<Journal>;
  const list = <T>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
  return {
    ...d,
    userName: d.userName || "Trader",
    startingCapital: Number(d.startingCapital) || 0,
    trades: list<Trade>(d.trades).map((t) => ({ ...t, accounts: list<string>(t.accounts) })),
    accounts: list<Account>(d.accounts),
    ledger: list<Entry>(d.ledger),
    goals: list<Goal>(d.goals),
    dayNotes: d.dayNotes ?? {},
    scope: list<string>(d.scope),
  };
}

/** Applies one change and leaves every other field of the stored journal as it was. */
export function apply(raw: Record<string, unknown>, op: Op): Record<string, unknown> {
  if (op.type === "note") return { ...raw, dayNotes: { ...(raw.dayNotes as object), [op.date]: op.text } };
  if (op.type === "profile") return { ...raw, userName: op.userName, startingCapital: op.startingCapital };
  const list = (Array.isArray(raw[op.collection]) ? raw[op.collection] : []) as { id: string }[];
  if (op.type === "remove") return { ...raw, [op.collection]: list.filter((x) => x.id !== op.id) };
  const exists = list.some((x) => x.id === op.item.id);
  return { ...raw, [op.collection]: exists ? list.map((x) => (x.id === op.item.id ? op.item : x)) : [...list, op.item] };
}

const sum = (n: number[]) => n.reduce((a, v) => a + Math.round(v * 100), 0) / 100;

/** A trade copied to several accounts counts once per account, as in the original journal. Trades with no account count once. */
export const fills = (trades: Trade[], account = "") =>
  trades.flatMap((t) => (account ? (t.accounts.includes(account) ? [t] : []) : Array<Trade>(Math.max(1, t.accounts.length)).fill(t)));

export function stats(list: Trade[]) {
  const wins = list.filter((t) => t.pnl > 0);
  const losses = list.filter((t) => t.pnl < 0);
  const rated = list.filter((t) => typeof t.r === "number");
  const net = sum(list.map((t) => t.pnl));
  const gross = sum(wins.map((t) => t.pnl));
  const lost = Math.abs(sum(losses.map((t) => t.pnl)));
  return {
    n: list.length, net, wins: wins.length, losses: losses.length,
    winRate: list.length ? (wins.length / list.length) * 100 : 0,
    avgR: rated.length ? rated.reduce((a, t) => a + (t.r as number), 0) / rated.length : 0,
    expectancy: list.length ? net / list.length : 0,
    profitFactor: lost ? gross / lost : null,
  };
}

export function totals(j: Journal) {
  const payouts = sum(j.ledger.filter((e) => e.type === "payout").map((e) => e.amount));
  const expenses = sum(j.ledger.filter((e) => e.type === "expense").map((e) => e.amount));
  return { payouts, expenses, netPayouts: sum([payouts, -expenses]), balance: sum([j.startingCapital, payouts, -expenses]) };
}

export function goalProgress(j: Journal, g: Goal) {
  const t = totals(j);
  return g.source === "balance" ? t.balance : g.source === "pnl" ? stats(fills(j.trades)).net : g.source === "netpayouts" ? t.netPayouts : Number(g.current) || 0;
}

export function equity(trades: Trade[]) {
  let total = 0;
  return [0, ...[...trades].sort((a, b) => a.date.localeCompare(b.date)).map((t) => (total = sum([total, t.pnl])))];
}
