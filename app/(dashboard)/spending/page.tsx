import Link from "next/link";
import { CashFlow } from "@/components/CashFlow";
import { Export } from "@/components/Export";
import { GlassCard } from "@/components/GlassCard";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";
import { isIncome, isSpend, loadMoney } from "@/lib/data";
import { money, monthName, shiftMonth, signed, today, tone } from "@/lib/format";
import { SpendingView } from "./SpendingView";

export default async function SpendingPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireUser();
  const now = today();
  const asked = (await searchParams).month;
  const month = asked && /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) ? asked : now.slice(0, 7);
  const { finance, txns, missing } = await loadMoney(month, 5);
  const flow = Array.from({ length: 6 }, (_, i) => {
    const key = shiftMonth(month, i - 5);
    const inMonth = txns.filter((t) => t.date.startsWith(key));
    return { month: key, spent: inMonth.filter(isSpend).reduce((a, t) => a + t.cents, 0), income: inMonth.filter(isIncome).reduce((a, t) => a - t.cents, 0) };
  });
  const mine = txns.filter((t) => t.date.startsWith(month));
  const days: Record<string, { spent: number; received: number }> = {};
  const categories = new Map<string, number>();
  let spent = 0, received = 0;
  for (const t of mine) {
    const day = (days[t.date] ??= { spent: 0, received: 0 });
    if (isSpend(t)) { spent += t.cents; day.spent += t.cents; categories.set(t.category, (categories.get(t.category) ?? 0) + t.cents); }
    else if (isIncome(t)) { received -= t.cents; day.received -= t.cents; }
  }
  const previous = txns.filter((t) => t.date.startsWith(shiftMonth(month, -1)) && isSpend(t)).reduce((a, t) => a + t.cents, 0);
  const elapsed = month === now.slice(0, 7) ? Number(now.slice(8)) : new Date(Date.parse(`${shiftMonth(month, 1)}-01`) - 86400_000).getUTCDate();
  const top = [...categories].sort((a, b) => b[1] - a[1]);
  const places = new Map<string, { cents: number; times: number }>();
  for (const t of mine.filter(isSpend)) {
    const p = places.get(t.name) ?? { cents: 0, times: 0 };
    places.set(t.name, { cents: p.cents + t.cents, times: p.times + 1 });
  }
  const merchants = [...places].sort((a, b) => b[1].cents - a[1].cents).slice(0, 5);

  return (
    <>
      <header className="head">
        <div><h1>Spending</h1><p>{monthName(month)}</p></div>
        <div className="row wrap">
          <Export txns={mine} month={month} />
          <Link className="btn btn-quiet" href={`/spending?month=${shiftMonth(month, -1)}`}>‹ Previous</Link>
          <Link className="btn btn-quiet" href={`/spending?month=${shiftMonth(month, 1)}`}>Next ›</Link>
        </div>
      </header>
      {missing && <div className="error" role="alert">Run supabase/dashboard.sql in Supabase to add entries by hand.</div>}
      {finance.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      {finance.banks.filter((b) => b.error).map((b) => <div key={b.itemId} className="error">{b.name}: {b.error}</div>)}
      <div className="tiles">
        <StatTile label="Spent" value={money(spent)} note={previous ? `${money(previous)} the month before` : undefined} />
        <StatTile label="Received" value={money(received)} tone={received ? "up" : ""} />
        <StatTile label="Left over" value={signed(received - spent)} tone={tone(received - spent)} />
        <StatTile label="Per day" value={money(Math.round(spent / Math.max(1, elapsed)))} />
      </div>
      <GlassCard title="Cash flow, last 6 months"><CashFlow months={flow} /></GlassCard>
      <SpendingView key={month} month={month} today={now} txns={mine} days={days} />
      {merchants.length > 0 && (
        <GlassCard title="Top places">
          <ul className="list">{merchants.map(([name, p], i) => <li key={name}><div className="line hoverable"><span className="ticker">{i + 1}</span><span className="grow"><b>{name}</b><small>{p.times} {p.times === 1 ? "visit" : "visits"}</small></span><span className="num">{money(p.cents)}</span></div></li>)}</ul>
        </GlassCard>
      )}
      {top.length > 0 && (
        <GlassCard title="By category">
          {top.map(([name, c]) => <div key={name} className="bar"><div className="row between"><span className="cap">{name}</span><span className="num">{money(c)}</span></div><progress max={top[0][1]} value={c} /></div>)}
        </GlassCard>
      )}
    </>
  );
}
