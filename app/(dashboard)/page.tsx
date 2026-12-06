import Link from "next/link";
import { Activity } from "@/components/Activity";
import { Donut, LineChart } from "@/components/Charts";
import { CountUp } from "@/components/CountUp";
import { Goals } from "@/components/Goals";
import { Actions, Capsule, Gauge, SpendBars } from "@/components/Glass";
import { GlassCard } from "@/components/GlassCard";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";
import { loadBills, loadBudgets, nextDue } from "@/lib/plan";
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
  const [history, goals, budgets, bills] = await Promise.all([loadHistory(), loadGoals(), loadBudgets(), loadBills()]);
  const watch = budgets.rows
    .map((b) => ({ ...b, spent: data.txns.filter((t) => t.date.startsWith(month) && isSpend(t) && t.category.toLowerCase() === b.category).reduce((a, t) => a + t.cents, 0) }))
    .sort((a, b) => b.spent / b.limit_cents - a.spent / a.limit_cents)
    .slice(0, 4);
  const upcoming = bills.rows.map((b) => ({ ...b, due: nextDue(b.day, now) })).sort((a, b) => a.due.inDays - b.due.inDays).slice(0, 4);

  const since = range === "all" ? "" : new Date(Date.parse(now) - Number(range) * 86400_000).toISOString().slice(0, 10);
  const points = history.filter((h) => h.date >= since).map((h) => ({ date: h.date, cents: h.cash + h.investments + h.assets - h.debt }));
  const change = points.length > 1 ? points[points.length - 1].cents - points[0].cents : null;

  const total = (list: typeof txns) => list.reduce((a, t) => a + Math.abs(t.cents), 0);
  const spent = total(txns.filter((t) => t.date.startsWith(month) && isSpend(t)));
  const earned = total(txns.filter((t) => t.date.startsWith(month) && isIncome(t)));
  // Compare with the same number of days of last month.
  const before = total(txns.filter((t) => t.date.startsWith(last) && t.date.slice(8) <= now.slice(8) && isSpend(t)));

  const assets = worth.cash + worth.investments + worth.assets;
  const lastFull = total(txns.filter((t) => t.date.startsWith(last) && isSpend(t)));
  const dayNow = Number(now.slice(8));
  const daily = Array.from({ length: new Date(Date.parse(`${shiftMonth(month, 1)}-01`) - 86400_000).getUTCDate() }, (_, i) => total(txns.filter((t) => t.date === `${month}-${String(i + 1).padStart(2, "0")}` && isSpend(t))));
  const monthLabel = new Date(`${now}T12:00:00`).toLocaleDateString("en-US", { month: "short" });

  const current = (g: Goal) => (g.source === "networth" ? worth.total : g.source === "cash" ? worth.cash : g.source === "investments" ? worth.investments : g.current_cents);

  return (
    <>
      <header className="head"><div><h1>Overview</h1><p>{new Date(`${now}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p></div></header>
      {missing && <div className="error" role="alert">Some of your data could not be loaded. Check that the SQL files in supabase/ have been run.</div>}
      {finance.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      {finance.banks.filter((b) => b.error).map((b) => <div key={b.itemId} className="error">{b.name}: {b.error}</div>)}

      <section className="hero">
        <div className="panel">
          <div className="row between"><span className="label">Net worth</span><span className="label">{worth.count} {worth.count === 1 ? "account" : "accounts"}</span></div>
          <strong>{worth.count ? <CountUp cents={worth.total} /> : "$—"}</strong>
          {worth.count ? (
            <div className="row wrap">
              {change === null ? <span className="delta">History starts today</span> : <span className={`delta ${tone(change)}`}>{change >= 0 ? "▲" : "▼"} {signed(change)}{points[0].cents > 0 && ` · ${((change / points[0].cents) * 100).toFixed(1)}%`}</span>}
              {change !== null && <span>{range === "all" ? "since you started" : `over ${RANGES.find(([v]) => v === range)![1]}`}</span>}
            </div>
          ) : <div className="row"><Link href="/accounts">Add your first account →</Link></div>}
        </div>
        <Actions />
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
        <section className="card">
          <div className="row between"><span className="label">Spent this month</span><Link className="corner" href="/spending" aria-label="Open the spending calendar">↗</Link></div>
          <div className="big-number"><CountUp cents={spent} /></div>
          <SpendBars days={daily} month={monthLabel} todayDay={dayNow} />
          {lastFull > 0
            ? <Capsule tone={spent > lastFull ? "warn" : ""} pct={(spent / lastFull) * 100} left={`${Math.round((spent / lastFull) * 100)}% of last month`} right={spent > lastFull ? `${money(spent - lastFull)} over` : `${money(lastFull - spent)} under`} />
            : <Capsule pct={0} left="No spending last month" right="" />}
          <p>{before ? `${money(Math.abs(spent - before))} ${spent > before ? "more" : "less"} than by this day last month.` : "Your daily spending appears here."}</p>
        </section>
        <div className="stack">
          <div className="gauges">
            <Gauge tone="mint" label="Savings rate" pct={earned ? Math.max(0, ((earned - spent) / earned) * 100) : 0} detail={earned ? `${signed(earned - spent)} left over` : "No income yet"} />
            <Gauge tone="rose" label="Debt ratio" pct={assets ? (worth.debt / assets) * 100 : 0} detail={`${money(worth.debt)} owed`} />
          </div>
          <Capsule tone="gold" pct={earned ? (spent / earned) * 100 : 0} left={`Spent ${money(spent)}`} right={`Received ${money(earned)}`} />
        </div>
      </div>

      <GlassCard title="Where it sits">
        <Donut parts={[{ name: "cash", cents: worth.cash }, { name: "investments", cents: worth.investments }, { name: "other assets", cents: worth.assets }]} />
      </GlassCard>

      <div className="cols">
        <section className="card">
          <div className="row between"><h2>Budget watch</h2><Link className="corner" href="/budgets" aria-label="Open budgets">↗</Link></div>
          {watch.length === 0 && <p className="empty">Set a budget to track it here.</p>}
          {watch.map((b) => <div key={b.id} className="bar"><span className="cap">{b.category}</span><Capsule tone={b.spent > b.limit_cents ? "warn" : b.spent > b.limit_cents * 0.8 ? "gold" : ""} pct={(b.spent / b.limit_cents) * 100} left={money(b.spent)} right={`of ${money(b.limit_cents)}`} /></div>)}
        </section>
        <section className="card">
          <div className="row between"><h2>Upcoming bills</h2><Link className="corner" href="/budgets" aria-label="Open bills">↗</Link></div>
          {upcoming.length === 0 && <p className="empty">Add bills to see what is due next.</p>}
          <ul className="list">{upcoming.map((b) => <li key={b.id}><div className="line hoverable"><span className="grow"><b>{b.name}</b><small>{shortDate(b.due.date)}</small></span><span className="pill">{b.due.inDays === 0 ? "Today" : `${b.due.inDays}d`}</span><span className="num">{money(b.cents)}</span></div></li>)}</ul>
        </section>
      </div>

      <div id="goals" className="stack">
        <Goals goals={goals.map((g) => ({ ...g, have: current(g) }))} today={now} />
      </div>

      {txns.length > 0 && (
        <GlassCard title="Latest activity">
          <Activity txns={txns.slice(0, 8)} />
        </GlassCard>
      )}
    </>
  );
}
