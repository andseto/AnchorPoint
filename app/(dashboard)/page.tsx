import Link from "next/link";
import { Activity } from "@/components/Activity";
import { Donut, LineChart } from "@/components/Charts";
import { CountUp } from "@/components/CountUp";
import { Goals } from "@/components/Goals";
import { GlassCard } from "@/components/GlassCard";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";
import { isIncome, isSpend, loadGoals, loadHistory, loadMoney, recordSnapshot, type Goal } from "@/lib/data";
import { money, shiftMonth, shortDate, signed, today, tone } from "@/lib/format";

const RANGES = [["30", "30 days"], ["90", "90 days"], ["365", "1 year"], ["all", "All"]];

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireUser();
  const asked = (await searchParams).range;
  const range = RANGES.some(([v]) => v === asked) ? asked! : "90";
  const now = today(), month = now.slice(0, 7), last = shiftMonth(month, -1);
  const data = await loadMoney(month);
  const { finance, worth, txns, missing } = data;
  await recordSnapshot(finance, worth, missing);
  const [history, goals] = await Promise.all([loadHistory(), loadGoals()]);

  const since = range === "all" ? "" : new Date(Date.parse(now) - Number(range) * 86400_000).toISOString().slice(0, 10);
  const points = history.filter((h) => h.date >= since).map((h) => ({ date: h.date, cents: h.cash + h.investments + h.assets - h.debt }));
  const change = points.length > 1 ? points[points.length - 1].cents - points[0].cents : null;

  const total = (list: typeof txns) => list.reduce((a, t) => a + Math.abs(t.cents), 0);
  const spent = total(txns.filter((t) => t.date.startsWith(month) && isSpend(t)));
  const earned = total(txns.filter((t) => t.date.startsWith(month) && isIncome(t)));
  // Compare with the same number of days of last month.
  const before = total(txns.filter((t) => t.date.startsWith(last) && t.date.slice(8) <= now.slice(8) && isSpend(t)));

  const current = (g: Goal) => (g.source === "networth" ? worth.total : g.source === "cash" ? worth.cash : g.source === "investments" ? worth.investments : g.current_cents);

  return (
    <>
      <header className="head"><div><h1>Overview</h1><p>{new Date(`${now}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p></div></header>
      {missing && <div className="error" role="alert">Run supabase/dashboard.sql in Supabase to turn on goals, history and manual entries.</div>}
      {finance.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      {finance.banks.filter((b) => b.error).map((b) => <div key={b.itemId} className="error">{b.name}: {b.error}</div>)}

      <section className="hero">
        <span className="label">Net worth</span>
        <strong>{worth.count ? <CountUp cents={worth.total} /> : "$—"}</strong>
        {worth.count ? (
          <div className="row wrap">
            {change === null ? <span className="delta">History starts today</span> : <span className={`delta ${tone(change)}`}>{change >= 0 ? "▲" : "▼"} {signed(change)}{points[0].cents > 0 && ` · ${((change / points[0].cents) * 100).toFixed(1)}%`}</span>}
            {change !== null && <span>{range === "all" ? "since you started" : `over ${RANGES.find(([v]) => v === range)![1]}`}</span>}
          </div>
        ) : <Link href="/accounts">Add your first account →</Link>}
      </section>

      <div className="tiles">
        <StatTile label="Cash" cents={worth.cash} icon="cash" />
        <StatTile label="Investments" cents={worth.investments} icon="invest" />
        <StatTile label="Other assets" cents={worth.assets} icon="asset" />
        <StatTile label="Debt" cents={worth.debt} icon="debt" tone={worth.debt ? "down" : ""} />
      </div>

      <GlassCard>
        <div className="row between wrap">
          <h2>Net worth over time</h2>
          <nav className="tabs">{RANGES.map(([v, label]) => <Link key={v} href={`/?range=${v}`} scroll={false} aria-current={range === v ? "true" : undefined}>{label}</Link>)}</nav>
        </div>
        <LineChart points={points} />
      </GlassCard>

      <div className="cols">
        <GlassCard title="Where it sits">
          <Donut parts={[{ name: "cash", cents: worth.cash }, { name: "investments", cents: worth.investments }, { name: "other assets", cents: worth.assets }]} />
        </GlassCard>
        <GlassCard title="This month">
          <div className="flow">
            <div className="row between"><span>Spent</span><span className="num">{money(spent)}</span></div>
            <progress className="down" max={Math.max(spent, earned, 1)} value={spent} aria-label="Spent" />
            <div className="row between"><span>Received</span><span className="num up">{money(earned)}</span></div>
            <progress className="up" max={Math.max(spent, earned, 1)} value={earned} aria-label="Received" />
          </div>
          <div className="row between total"><span>Left over</span><span className={`delta ${tone(earned - spent)}`}>{signed(earned - spent)}</span></div>
          <p>{before ? `${money(Math.abs(spent - before))} ${spent > before ? "more" : "less"} spent than by this day last month.` : "No spending last month to compare with."}</p>
          <p><Link className="link arrow" href="/spending">Open the spending calendar <span>→</span></Link></p>
        </GlassCard>
      </div>

      <Goals goals={goals.map((g) => ({ ...g, have: current(g) }))} today={now} />

      {txns.length > 0 && (
        <GlassCard title="Latest activity">
          <Activity txns={txns.slice(0, 8)} />
        </GlassCard>
      )}
    </>
  );
}
