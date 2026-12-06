import Form from "next/form";
import Link from "next/link";
import { Activity } from "@/components/Activity";
import { Donut, LineChart } from "@/components/Charts";
import { CountUp } from "@/components/CountUp";
import { Goals } from "@/components/Goals";
import { Capsule, Gauge, SpendBars } from "@/components/Glass";
import { GlassCard } from "@/components/GlassCard";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Attention, SafeToSpend } from "@/components/Insights";
import { alerts, forecast, safeToSpend } from "@/lib/insights";
import { requireUser } from "@/lib/auth";
import { loadBills, loadBudgets, nextDue } from "@/lib/plan";
import { isIncome, isSpend, loadGoals, loadHistory, loadMoney, recordSnapshot, type Goal } from "@/lib/data";
import { money, shiftMonth, shortDate, signed, today, tone } from "@/lib/format";

const RANGES = [["30", "30 days"], ["90", "90 days"], ["365", "1 year"], ["all", "All"], ["custom", "Custom"]];
const isDate = (v?: string) => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)));

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  await requireUser();
  const query = await searchParams;
  const asked = query.range;
  const range = RANGES.some(([v]) => v === asked) ? asked! : "90";
  const now = today(), month = now.slice(0, 7), last = shiftMonth(month, -1);
  const data = await loadMoney(month);
  const { finance, worth, txns, missing } = data;
  await recordSnapshot(finance, worth, missing);
  const [history, goals, budgets, bills] = await Promise.all([loadHistory(), loadGoals(), loadBudgets(), loadBills()]);
  const used = budgets.rows
    .map((b) => ({ ...b, spent: data.txns.filter((t) => t.date.startsWith(month) && isSpend(t) && t.category.toLowerCase() === b.category).reduce((a, t) => a + t.cents, 0) }))
    .sort((a, b) => b.spent / b.limit_cents - a.spent / a.limit_cents);
  const watch = used.slice(0, 4);
  const scheduled = bills.rows.map((b) => ({ ...b, due: nextDue(b.day, now) })).sort((a, b) => a.due.inDays - b.due.inDays);
  const upcoming = scheduled.slice(0, 4);

  const daysAgo = (n: number) => new Date(Date.parse(now) - n * 86400_000).toISOString().slice(0, 10);
  const custom = range === "custom";
  let from = custom ? (isDate(query.from) ? query.from! : daysAgo(90)) : range === "all" ? "" : daysAgo(Number(range));
  let to = custom && isDate(query.to) ? query.to! : now;
  if (from > to) [from, to] = [to, from];
  const points = history.filter((h) => h.date >= from && h.date <= to).map((h) => ({ date: h.date, cents: h.cash + h.investments + h.assets - h.debt }));
  // A range that ended earlier shows the figure from its last day, not today's.
  const headline = to < now && points.length ? points[points.length - 1].cents : worth.total;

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

  const period = custom ? `${shortDate(from)} to ${shortDate(to)}` : range === "all" ? "since you started" : `over ${RANGES.find(([v]) => v === range)![1]}`;
  const split = [["Cash", worth.cash], ["Investments", worth.investments], ["Other assets", worth.assets], ["Debt", worth.debt]] as const;

  const current = (g: Goal) => (g.source === "networth" ? worth.total : g.source === "cash" ? worth.cash : g.source === "investments" ? worth.investments : g.current_cents);

  const tracked = goals.map((g) => ({ ...g, have: current(g), forecast: forecast(g, current(g), history, now) }));
  const spendable = safeToSpend(worth.cash, scheduled, tracked, now);
  const flags = alerts({ today: now, bills: scheduled, budgets: used, cards: finance.banks.flatMap((b) => b.accounts), spending: txns.filter(isSpend) });

  return (
    <>
      <header className="head">
        <div><h1>Overview</h1><p>{new Date(`${now}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p></div>
      </header>
      {missing && <div className="error" role="alert">Some of your data could not be loaded. Check that the SQL files in supabase/ have been run.</div>}
      {finance.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      {finance.banks.filter((b) => b.error).map((b) => <div key={b.itemId} className="error">{b.name}: {b.error}</div>)}

      <div className="dash">
      <section className="card worth">
        <div className="row between wrap">
          <span className="label">Net worth · {worth.count} {worth.count === 1 ? "account" : "accounts"}</span>
          <nav className="tabs">{RANGES.map(([v, label]) => <Link key={v} href={`/?range=${v}`} scroll={false} aria-current={range === v ? "true" : undefined}>{label}</Link>)}</nav>
        </div>
        {custom && (
          <Form action="/" scroll={false} className="dates" key={`${from}-${to}`}>
            <input type="hidden" name="range" value="custom" />
            <Input label="From" name="from" type="date" defaultValue={from} max={now} required />
            <Input label="To" name="to" type="date" defaultValue={to} max={now} required />
            <Button variant="quiet">Show</Button>
          </Form>
        )}
        {worth.count
          ? <LineChart points={points} headline={headline} period={period} empty={custom ? "There are fewer than two saved days between those dates." : undefined} />
          : <p className="empty"><Link className="link" href="/accounts">Add your first account →</Link></p>}
        <dl className="split">
          {split.map(([label, cents]) => <div key={label}><dt className="label">{label}</dt><dd className={label === "Debt" && cents ? "down" : ""}><CountUp cents={cents} /></dd></div>)}
        </dl>
      </section>

      <div className="side">
        <section className="card">
          <div className="row between"><span className="label">Spent this month</span><Link className="corner" href="/spending" aria-label="Open the spending calendar">↗</Link></div>
          <div className="big-number"><CountUp cents={spent} /></div>
          <SpendBars days={daily} month={monthLabel} todayDay={dayNow} />
          {lastFull > 0
            ? <Capsule tone={spent > lastFull ? "warn" : ""} pct={(spent / lastFull) * 100} left={`${Math.round((spent / lastFull) * 100)}% of last month`} right={spent > lastFull ? `${money(spent - lastFull)} over` : `${money(lastFull - spent)} under`} />
            : <Capsule pct={0} left="No spending last month" right="" />}
          <p>{before ? `${money(Math.abs(spent - before))} ${spent > before ? "more" : "less"} than by this day last month.` : "Your daily spending appears here."}</p>
        </section>
        <section className="card">
          <div className="row between"><span className="label">Left over this month</span><Link className="corner" href="/spending" aria-label="Open cash flow">↗</Link></div>
          <div className={`big-number ${tone(earned - spent)}`}>{earned ? signed(earned - spent) : "—"}</div>
          <Capsule tone="gold" pct={earned ? (spent / earned) * 100 : 0} left={`Spent ${money(spent)}`} right={`Received ${money(earned)}`} />
          <div className="gauges">
            <Gauge tone="mint" label="Savings rate" pct={earned ? Math.max(0, ((earned - spent) / earned) * 100) : 0} detail={earned ? "of income kept" : "No income yet"} />
            <Gauge tone="rose" label="Debt ratio" pct={assets ? (worth.debt / assets) * 100 : 0} detail={`${money(worth.debt)} owed`} />
          </div>
        </section>
      </div>

      <Attention items={flags} />
      <SafeToSpend cash={worth.cash} figures={spendable} />

      <div id="goals" className="column goal-area">
        <Goals goals={tracked} today={now} />
      </div>

      <div className="column">
        <div className="titlebar"><h2 className="section">Plan</h2></div>
        <section className="card">
          <div className="row between"><h2>Budgets</h2><Link className="corner" href="/budgets" aria-label="Open budgets">↗</Link></div>
          {watch.length === 0 && <p className="empty">Set a budget to track it here.</p>}
          {watch.map((b) => <div key={b.id} className="bar"><span className="cap">{b.category}</span><Capsule tone={b.spent > b.limit_cents ? "warn" : b.spent > b.limit_cents * 0.8 ? "gold" : ""} pct={(b.spent / b.limit_cents) * 100} left={money(b.spent)} right={`of ${money(b.limit_cents)}`} /></div>)}
        </section>
        <section className="card">
          <div className="row between"><h2>Upcoming bills</h2><Link className="corner" href="/budgets" aria-label="Open bills">↗</Link></div>
          {upcoming.length === 0 && <p className="empty">Add bills to see what is due next.</p>}
          <ul className="list">{upcoming.map((b) => <li key={b.id}><div className="line hoverable"><span className="grow"><b>{b.name}</b><small>{shortDate(b.due.date)}</small></span><span className="pill">{b.due.inDays === 0 ? "Today" : `${b.due.inDays}d`}</span><span className="num">{money(b.cents)}</span></div></li>)}</ul>
        </section>
      </div>

      </div>

      <h2 className="section">Accounts and activity</h2>
      <div className={txns.length ? "lopsided" : "stack"}>
        {txns.length > 0 && (
          <GlassCard title="Latest activity">
            <Activity txns={txns.slice(0, 6)} />
          </GlassCard>
        )}
        <GlassCard title="Where it sits">
          <Donut parts={[{ name: "cash", cents: worth.cash }, { name: "investments", cents: worth.investments }, { name: "other assets", cents: worth.assets }]} />
        </GlassCard>
      </div>
    </>
  );
}
