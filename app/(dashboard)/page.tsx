import Link from "next/link";
import { LineChart } from "@/components/Chart";
import { GlassCard } from "@/components/GlassCard";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";
import { loadFinance, netWorth } from "@/lib/finance";
import { money, signed, tone } from "@/lib/format";
import { equity, fills, goalProgress, stats, totals } from "@/lib/journal";
import { loadJournal } from "@/lib/load-journal";

export default async function OverviewPage() {
  await requireUser();
  const [journal, finance] = await Promise.all([loadJournal(), loadFinance()]);
  const n = netWorth(finance);
  const list = journal ? fills(journal.trades) : [];
  const s = stats(list);
  const goal = journal && (journal.goals.find((g) => g.category === "MAIN GOAL") ?? journal.goals[0]);
  const pct = journal && goal && goal.target ? Math.max(0, Math.min(100, (goalProgress(journal, goal) / goal.target) * 100)) : 0;
  return (
    <>
      <header className="head"><div><h1>Hello{journal ? `, ${journal.userName}` : ""}</h1><p>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p></div></header>
      <section className="hero">
        <span className="label">Net worth</span>
        <strong>{n.count ? money(n.total / 100) : "—"}</strong>
        {n.count ? <div className="row wrap"><span>Cash {money(n.cash / 100)}</span><span>Investments {money(n.investments / 100)}</span><span>Debt {money(n.debt / 100)}</span></div> : <Link href="/setup">Connect your accounts →</Link>}
      </section>
      {finance.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      {!journal && <div className="error" role="alert">Could not load your journal. Run supabase/setup.sql, then refresh.</div>}
      {journal && (
        <>
          <div className="tiles">
            <StatTile label="Trading P&L" value={signed(s.net)} tone={tone(s.net)} note={`${s.n} fills`} />
            <StatTile label="Win rate" value={`${Math.round(s.winRate)}%`} note={`${s.avgR.toFixed(2)}R average`} />
            <StatTile label="Business balance" value={money(totals(journal).balance)} />
          </div>
          <GlassCard title="Trading equity"><LineChart values={equity(list)} label="Cumulative trading profit and loss" /></GlassCard>
          {goal && <GlassCard title={goal.title}><progress max={100} value={pct} /><p>{money(goalProgress(journal, goal))} of {money(goal.target)} · <Link className="link" href="/journal">Open journal</Link></p></GlassCard>}
        </>
      )}
    </>
  );
}
