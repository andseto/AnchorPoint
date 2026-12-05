import Link from "next/link";
import { Button } from "@/components/Button";
import { ManualForm, Remove } from "@/components/Forms";
import { GlassCard } from "@/components/GlassCard";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";
import { loadMoney } from "@/lib/data";
import type { Row } from "@/lib/finance";
import { money, tone } from "@/lib/format";
import { removeBank } from "./actions";
import { ConnectBank } from "./ConnectBank";

function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="list">
      {rows.map((r) => <li key={r.id}><div className="line"><span className="grow"><b>{r.name}</b><small className="cap">{r.detail}</small></span><span className={`num ${r.debt ? "down" : ""}`}>{money(r.cents)}</span></div></li>)}
    </ul>
  );
}

export default async function AccountsPage() {
  await requireUser();
  const { finance: f, manual, worth, missing } = await loadMoney();
  return (
    <>
      <header className="head"><div><h1>Accounts</h1><p>Everything that counts toward your net worth</p></div></header>
      {missing && <div className="error" role="alert">Run supabase/dashboard.sql in Supabase to add accounts by hand.</div>}
      {f.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      <div className="tiles">
        <StatTile label="Net worth" value={money(worth.total)} tone={tone(worth.total)} />
        <StatTile label="Assets" value={money(worth.total + worth.debt)} />
        <StatTile label="Debt" value={money(worth.debt)} tone={worth.debt ? "down" : ""} />
      </div>
      {f.hasPlaid ? <ConnectBank /> : <GlassCard title="Banks and cards"><p><Link className="link" href="/setup">Add your Plaid keys in Setup</Link> to connect a bank.</p></GlassCard>}
      {f.banks.map((b) => (
        <GlassCard key={b.itemId} title={b.name}>
          {b.error && <div className="error">{b.error}</div>}
          <Rows rows={b.accounts} />
          <form action={removeBank}><input type="hidden" name="itemId" value={b.itemId} /><Button variant="quiet">Remove bank</Button></form>
        </GlassCard>
      ))}
      <GlassCard title="Brokerage">
        {!f.hasSnaptrade ? <p><Link className="link" href="/setup">Add your SnapTrade keys in Setup</Link> to see Fidelity.</p>
          : f.brokerage.length ? <Rows rows={f.brokerage} />
          : <p>No accounts yet. Connect Fidelity in the <a className="link" href="https://dashboard.snaptrade.com/home" target="_blank" rel="noopener noreferrer">SnapTrade dashboard</a>, then refresh.</p>}
      </GlassCard>
      {f.holdings.length > 0 && (
        <GlassCard title="Holdings">
          <ul className="list">{f.holdings.map((h) => <li key={h.id}><div className="line"><span className="grow"><b>{h.symbol}</b><small>{h.units} units{h.name && ` · ${h.name}`}</small></span><span className="num">{money(h.cents)}</span></div></li>)}</ul>
        </GlassCard>
      )}
      <GlassCard title="Added by hand">
        {manual.length === 0 && <p>Add anything that can&apos;t be connected: cash, a car, a prop firm payout account, a loan.</p>}
        <ul className="list">
          {manual.map((a) => (
            <li key={a.id} className="manual">
              <div className="line"><span className="grow"><b>{a.name}</b><small className="cap">{a.kind}</small></span><span className={`num ${a.kind === "debt" ? "down" : ""}`}>{money(a.cents)}</span></div>
              <ManualForm account={a} />
              <Remove table="manual_accounts" id={a.id} />
            </li>
          ))}
        </ul>
        <ManualForm />
      </GlassCard>
    </>
  );
}
