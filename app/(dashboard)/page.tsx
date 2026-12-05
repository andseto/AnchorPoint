import Link from "next/link";
import { Donut, LineChart } from "@/components/Charts";
import { GoalForm, Remove } from "@/components/Forms";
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
        <strong>{worth.count ? money(worth.total) : "$—"}</strong>
        {worth.count ? <span>{change === null ? "History starts today" : `${signed(change)} over this range`}</span> : <Link href="/accounts">Add your first account →</Link>}
      </section>

      <div className="tiles">
        <StatTile label="Cash" value={money(worth.cash)} />
        <StatTile label="Investments" value={money(worth.investments)} />
        <StatTile label="Other assets" value={money(worth.assets)} />
        <StatTile label="Debt" value={money(worth.debt)} tone={worth.debt ? "down" : ""} />
      </div>

      <GlassCard>
        <div className="row between wrap">
          <h2>Net worth over time</h2>
          <nav className="tabs">{RANGES.map(([v, label]) => <Link key={v} href={`/?range=${v}`} aria-current={range === v ? "true" : undefined}>{label}</Link>)}</nav>
        </div>
        <LineChart points={points} />
      </GlassCard>

      <div className="cols">
        <GlassCard title="Where it sits">
          <Donut parts={[{ name: "cash", cents: worth.cash }, { name: "investments", cents: worth.investments }, { name: "other assets", cents: worth.assets }]} />
        </GlassCard>
        <GlassCard title="This month">
          <div className="row between"><span>Spent</span><span className="num">{money(spent)}</span></div>
          <div className="row between"><span>Received</span><span className="num up">{money(earned)}</span></div>
          <div className="row between"><span>Left over</span><span className={`num ${tone(earned - spent)}`}>{signed(earned - spent)}</span></div>
          <p>{before ? `${money(Math.abs(spent - before))} ${spent > before ? "more" : "less"} spent than by this day last month.` : "No spending last month to compare with."}</p>
          <p><Link className="link" href="/spending">Open the spending calendar →</Link></p>
        </GlassCard>
      </div>

      <header className="row between"><h2 className="section">Goals</h2></header>
      <div className="cols">
        {goals.map((g) => {
          const have = current(g);
          const pct = Math.max(0, Math.min(100, (have / g.target_cents) * 100));
          return (
            <GlassCard key={g.id}>
              <div className="row between"><h2>{g.title}</h2><span className="pill">{Math.round(pct)}%</span></div>
              <progress max={100} value={pct} />
              <p>{money(have)} of {money(g.target_cents)}{g.target_date && ` · by ${shortDate(g.target_date)}`}</p>
              <GoalForm goal={g} />
              <Remove table="goals" id={g.id} />
            </GlassCard>
          );
        })}
        <GlassCard title={goals.length ? "Another goal" : "Set your first goal"}><GoalForm /></GlassCard>
      </div>

      {txns.length > 0 && (
        <GlassCard title="Latest activity">
          <ul className="list">{txns.slice(0, 8).map((t) => <li key={t.id}><div className="line"><span className="grow"><b>{t.name}</b><small>{shortDate(t.date)} · <span className="cap">{t.category}</span></small></span><span className={`num ${tone(-t.cents)}`}>{signed(-t.cents)}</span></div></li>)}</ul>
        </GlassCard>
      )}
    </>
  );
}
