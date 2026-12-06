import Link from "next/link";
import { Donut, LineChart } from "@/components/Charts";
import { HoldingForm, Remove } from "@/components/Forms";
import { GlassCard } from "@/components/GlassCard";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";
import { loadHistory, loadMoney } from "@/lib/data";
import { money, signed, tone } from "@/lib/format";

export default async function InvestmentsPage() {
  await requireUser();
  const [{ finance, holdings, own, holdingsReady, worth }, history] = await Promise.all([loadMoney(), loadHistory()]);
  const priced = holdings.filter((h) => h.cost !== null);
  const cost = priced.reduce((a, h) => a + (h.cost ?? 0), 0);
  const gain = priced.reduce((a, h) => a + h.cents - (h.cost ?? 0), 0);
  const bySymbol = new Map<string, number>();
  for (const h of holdings) bySymbol.set(h.symbol, (bySymbol.get(h.symbol) ?? 0) + h.cents);
  const ranked = [...bySymbol].sort((a, b) => b[1] - a[1]);
  const parts = ranked.slice(0, 4).map(([name, cents]) => ({ name, cents }));
  if (ranked.length > 4) parts.push({ name: "everything else", cents: ranked.slice(4).reduce((a, [, c]) => a + c, 0) });
  const best = [...priced].filter((h) => h.cost).sort((a, b) => b.cents / b.cost! - a.cents / a.cost!)[0];

  return (
    <>
      <header className="head"><div><h1>Investments</h1><p>Brokerages, retirement and anything you add</p></div></header>
      {!holdingsReady && <div className="error" role="alert">Run supabase/finance.sql in Supabase to add holdings by hand.</div>}
      {finance.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      <div className="tiles">
        <StatTile label="Total invested" cents={worth.investments} icon="invest" />
        <StatTile label="Total gain" value={priced.length ? signed(gain) : "—"} tone={tone(gain)} icon="asset" note={cost ? `${((gain / cost) * 100).toFixed(1)}% on ${money(cost)} cost` : "Needs cost basis"} />
        <StatTile label="Holdings" value={String(holdings.length)} icon="cash" />
        <StatTile label="Best performer" value={best ? best.symbol : "—"} icon="invest" note={best ? `${(((best.cents - best.cost!) / best.cost!) * 100).toFixed(1)}%` : undefined} />
      </div>
      <GlassCard title="Value over time"><LineChart points={history.map((h) => ({ date: h.date, cents: h.investments }))} /></GlassCard>
      <GlassCard title="Allocation"><Donut parts={parts} label="Invested" /></GlassCard>
      <GlassCard title="Holdings">
        {holdings.length === 0 && <p>No holdings yet. Connect a brokerage with <Link className="link" href="/setup">SnapTrade</Link> or add one below.</p>}
        <ul className="list">
          {holdings.map((h) => {
            const g = h.cost === null ? null : h.cents - h.cost;
            const mine = own.find((o) => o.id === h.ownId);
            return (
              <li key={h.id} className="manual">
                <div className="line hoverable">
                  <span className="ticker">{h.symbol.slice(0, 4)}</span>
                  <span className="grow"><b>{h.name || h.symbol}</b><small>{h.units} units · {worth.investments ? Math.round((h.cents / worth.investments) * 100) : 0}% of investments</small></span>
                  {g !== null && <span className={`delta ${tone(g)}`}>{signed(g)}</span>}
                  <span className="num">{money(h.cents)}</span>
                </div>
                {mine && <><HoldingForm holding={mine} /><Remove table="holdings" id={mine.id} /></>}
              </li>
            );
          })}
        </ul>
        <HoldingForm />
      </GlassCard>
    </>
  );
}
