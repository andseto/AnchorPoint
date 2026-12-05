import Link from "next/link";
import { Button } from "@/components/Button";
import { GlassCard } from "@/components/GlassCard";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";
import { loadFinance, netWorth, type Row } from "@/lib/finance";
import { money, shortDate, tone } from "@/lib/format";
import { removeBank } from "./actions";
import { ConnectBank } from "./ConnectBank";

const usd = (c: number) => money(c / 100);

function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="list">
      {rows.map((r) => <li key={r.id}><div className="line"><span className="grow"><b>{r.name}</b><small>{r.detail}</small></span><span className={`num ${r.debt ? "down" : ""}`}>{usd(r.cents)}</span></div></li>)}
    </ul>
  );
}

export default async function MoneyPage() {
  await requireUser();
  const f = await loadFinance();
  const n = netWorth(f);
  const month = new Date().toISOString().slice(0, 7);
  // Plaid reports money leaving an account as a positive amount. Transfers and card payments are not spending.
  const spent = new Map<string, number>();
  for (const t of f.txns) if (t.date.startsWith(month) && t.cents > 0 && !/transfer|loan payments/.test(t.category)) spent.set(t.category, (spent.get(t.category) ?? 0) + t.cents);
  const categories = [...spent].sort((a, b) => b[1] - a[1]);

  return (
    <>
      <header className="head"><div><h1>Money</h1><p>Live from your connections</p></div></header>
      {f.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      {!f.hasPlaid && !f.hasSnaptrade && <GlassCard title="Nothing connected yet"><p><Link className="link" href="/setup">Add your Plaid or SnapTrade keys</Link> to see balances here.</p></GlassCard>}
      <div className="tiles">
        <StatTile label="Cash" value={usd(n.cash)} />
        <StatTile label="Investments" value={usd(n.investments)} />
        <StatTile label="Debt" value={usd(n.debt)} tone={n.debt ? "down" : ""} />
      </div>
      {f.hasPlaid && <ConnectBank />}
      {f.banks.map((b) => (
        <GlassCard key={b.itemId} title={b.name}>
          {b.error && <div className="error">{b.error}</div>}
          <Rows rows={b.accounts} />
          <form action={removeBank}><input type="hidden" name="itemId" value={b.itemId} /><Button variant="quiet">Remove bank</Button></form>
        </GlassCard>
      ))}
      {f.hasSnaptrade && (
        <GlassCard title="Brokerage">
          {f.brokerage.length ? <Rows rows={f.brokerage} /> : <p>No accounts yet. Connect Fidelity in the <a className="link" href="https://dashboard.snaptrade.com/home" target="_blank" rel="noopener noreferrer">SnapTrade dashboard</a>, then refresh.</p>}
        </GlassCard>
      )}
      {f.holdings.length > 0 && (
        <GlassCard title="Holdings">
          <ul className="list">{f.holdings.map((h) => <li key={h.id}><div className="line"><span className="grow"><b>{h.symbol}</b><small>{h.units} units{h.name && ` · ${h.name}`}</small></span><span className="num">{usd(h.cents)}</span></div></li>)}</ul>
        </GlassCard>
      )}
      {categories.length > 0 && (
        <GlassCard title="Spending this month">
          {categories.map(([name, c]) => <div key={name} className="bar"><div className="row between"><span className="cap">{name}</span><span className="num">{usd(c)}</span></div><progress max={categories[0][1]} value={c} /></div>)}
        </GlassCard>
      )}
      {f.txns.length > 0 && (
        <GlassCard title="Recent transactions">
          <ul className="list">{f.txns.slice(0, 60).map((t) => <li key={t.id}><div className="line"><span className="grow"><b>{t.name}</b><small>{shortDate(t.date)} · <span className="cap">{t.category}</span>{t.pending && " · pending"}</small></span><span className={`num ${tone(-t.cents)}`}>{usd(-t.cents)}</span></div></li>)}</ul>
        </GlassCard>
      )}
    </>
  );
}
