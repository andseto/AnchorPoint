"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { LineChart } from "@/components/Chart";
import { GlassCard } from "@/components/GlassCard";
import { Input } from "@/components/Input";
import { StatTile } from "@/components/StatTile";
import { money, shortDate, signed, tone } from "@/lib/format";
import { equity, fills, goalProgress, stats, totals, type Account, type Entry, type Goal, type Journal, type Op, type Trade } from "@/lib/journal";
import { changeJournal } from "./actions";
import { AccountForm, EntryForm, GoalForm, Modal, today, TradeForm } from "./Forms";

const TABS = ["Trades", "Calendar", "Analytics", "Ledger", "Goals", "Accounts"] as const;
type Open = { kind: "trade"; item?: Trade } | { kind: "entry"; item?: Entry } | { kind: "goal"; item?: Goal } | { kind: "account"; item?: Account } | { kind: "day"; date: string } | { kind: "image"; src: string } | null;

export function JournalView({ journal: j }: { journal: Journal }) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Trades");
  const [account, setAccount] = useState("");
  const [open, setOpen] = useState<Open>(null);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [, startTransition] = useTransition();

  const save = async (op: Op) => {
    setError("");
    const res = await changeJournal(op).catch(() => ({ error: "Could not save. Large images can cause this." }));
    if (res.error) { setError(res.error); alert(res.error); return false; }
    startTransition(() => router.refresh());
    return true;
  };
  const close = () => setOpen(null);

  const trades = [...j.trades].filter((t) => !account || t.accounts.includes(account)).sort((a, b) => b.date.localeCompare(a.date));
  const list = fills(trades, account);
  const s = stats(list);
  const t = totals(j);

  return (
    <>
      <header className="head">
        <div><h1>Journal</h1><p>{j.userName} · {s.n} fills</p></div>
        <div className="row wrap">
          <Button onClick={() => setOpen({ kind: "trade" })}>+ Log trade</Button>
          <Button variant="quiet" onClick={() => setOpen({ kind: "entry" })}>+ Payout / expense</Button>
        </div>
      </header>
      {error && <div className="error" role="alert">{error}</div>}

      <div className="tiles">
        <StatTile label="Net P&L" value={signed(s.net)} tone={tone(s.net)} />
        <StatTile label="Win rate" value={`${Math.round(s.winRate)}%`} note={`${s.wins} won · ${s.losses} lost`} />
        <StatTile label="Average R" value={`${s.avgR.toFixed(2)}R`} note={`${signed(s.expectancy)} per fill`} />
        <StatTile label="Business balance" value={money(t.balance)} note={`${signed(t.netPayouts)} net payouts`} />
      </div>

      <div className="row between wrap">
        <div className="tabs" role="tablist">
          {TABS.map((x) => <button key={x} role="tab" aria-selected={tab === x} onClick={() => setTab(x)}>{x}</button>)}
        </div>
        {j.accounts.length > 0 && (
          <select className="input narrow" aria-label="Filter by account" value={account} onChange={(e) => setAccount(e.target.value)}>
            <option value="">All accounts</option>
            {j.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        )}
      </div>

      {tab === "Trades" && (
        <GlassCard>
          {trades.length === 0 && <p className="empty">No trades yet. Log your first one.</p>}
          <ul className="list">
            {trades.map((tr) => (
              <li key={tr.id}>
                <button className="line" onClick={() => setOpen({ kind: "trade", item: tr })}>
                  <span className={`badge ${tr.dir === "LONG" ? "up" : "down"}`}>{tr.dir}</span>
                  <span className="grow"><b>{tr.ticker}</b><small>{shortDate(tr.date)}{tr.setup && ` · ${tr.setup}`}{tr.accounts.length > 1 && ` · ${tr.accounts.length} accounts`}</small></span>
                  <span className={`num ${tone(tr.pnl)}`}>{signed(tr.pnl)}<small>{typeof tr.r === "number" ? `${tr.r}R` : ""}</small></span>
                </button>
                {tr.img && <button className="textbtn" onClick={() => setOpen({ kind: "image", src: tr.img })}><img className="thumb" src={tr.img} alt={`${tr.ticker} chart`} /></button>}
              </li>
            ))}
          </ul>
        </GlassCard>
      )}

      {tab === "Calendar" && <Calendar month={month} setMonth={setMonth} trades={trades} account={account} notes={j.dayNotes} pick={(date) => setOpen({ kind: "day", date })} />}

      {tab === "Analytics" && (
        <>
          <GlassCard title="Equity curve"><LineChart values={equity(list)} label="Cumulative profit and loss" /></GlassCard>
          <div className="cols">
            <Breakdown title="By setup" rows={group(list, (x) => x.setup || "No setup")} />
            <Breakdown title="By asset" rows={group(list, (x) => x.ticker)} />
          </div>
          <div className="tiles">
            <StatTile label="Profit factor" value={s.profitFactor === null ? "—" : s.profitFactor.toFixed(2)} />
            <StatTile label="Expectancy" value={signed(s.expectancy)} tone={tone(s.expectancy)} />
          </div>
        </>
      )}

      {tab === "Ledger" && (
        <>
          <ProfileForm journal={j} save={save} />
          <GlassCard title="Payouts and expenses">
            {j.ledger.length === 0 && <p className="empty">Nothing recorded yet.</p>}
            <ul className="list">
              {[...j.ledger].sort((a, b) => b.date.localeCompare(a.date)).map((e) => {
                const v = e.type === "payout" ? e.amount : -e.amount;
                return <li key={e.id}><button className="line" onClick={() => setOpen({ kind: "entry", item: e })}><span className="grow"><b>{e.category}</b><small>{shortDate(e.date)}{e.note && ` · ${e.note}`}</small></span><span className={`num ${tone(v)}`}>{signed(v)}</span></button></li>;
              })}
            </ul>
          </GlassCard>
        </>
      )}

      {tab === "Goals" && (
        <>
          <div className="row"><Button variant="quiet" onClick={() => setOpen({ kind: "goal" })}>+ New goal</Button></div>
          <div className="cols">
            {j.goals.map((g) => {
              const now = goalProgress(j, g);
              const pct = g.target ? Math.max(0, Math.min(100, (now / g.target) * 100)) : 0;
              return (
                <GlassCard key={g.id}>
                  {g.img && <img className="banner" src={g.img} alt="" />}
                  <div className="row between"><span className="label">{g.category}</span><button className="textbtn" onClick={() => setOpen({ kind: "goal", item: g })}>Edit</button></div>
                  <h2>{g.title}</h2>
                  <progress max={100} value={pct} />
                  <p>{money(now)} of {money(g.target)} · {Math.round(pct)}%</p>
                </GlassCard>
              );
            })}
          </div>
        </>
      )}

      {tab === "Accounts" && (
        <GlassCard title="Trading accounts">
          <ul className="list">
            {j.accounts.map((a) => {
              const st = stats(fills(j.trades, a.id));
              return <li key={a.id}><button className="line" onClick={() => setOpen({ kind: "account", item: a })}><svg className="dot" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill={a.color} /></svg><span className="grow"><b>{a.name}</b><small>{money(a.size)} · {st.n} fills</small></span><span className={`num ${tone(st.net)}`}>{signed(st.net)}</span></button></li>;
            })}
          </ul>
          <Button variant="quiet" onClick={() => setOpen({ kind: "account" })}>+ Add account</Button>
        </GlassCard>
      )}

      {open?.kind === "trade" && <TradeForm item={open.item} accounts={j.accounts} save={save} close={close} />}
      {open?.kind === "entry" && <EntryForm item={open.item} save={save} close={close} />}
      {open?.kind === "goal" && <GoalForm item={open.item} save={save} close={close} />}
      {open?.kind === "account" && <AccountForm item={open.item} save={save} close={close} />}
      {open?.kind === "image" && <Modal title="Image" close={close}><img className="full" src={open.src} alt="Attached chart" /></Modal>}
      {open?.kind === "day" && (
        <Modal title={shortDate(open.date)} close={close}>
          <ul className="list">{trades.filter((x) => x.date === open.date).map((x) => <li key={x.id}><button className="line" onClick={() => setOpen({ kind: "trade", item: x })}><span className="grow"><b>{x.ticker} · {x.dir}</b><small>{x.note}</small></span><span className={`num ${tone(x.pnl)}`}>{signed(x.pnl)}</span></button></li>)}</ul>
          <form className="form" onSubmit={async (e) => { e.preventDefault(); if (await save({ type: "note", date: open.date, text: String(new FormData(e.currentTarget).get("note") ?? "") })) close(); }}>
            <label className="field"><span className="label">Day note</span><textarea className="input" name="note" rows={4} defaultValue={j.dayNotes[open.date] ?? ""} /></label>
            <Button>Save note</Button>
          </form>
        </Modal>
      )}
    </>
  );
}

function ProfileForm({ journal, save }: { journal: Journal; save: (op: Op) => Promise<boolean> }) {
  return (
    <GlassCard title="Journal settings">
      <form className="form" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void save({ type: "profile", userName: String(f.get("name")).trim() || "Trader", startingCapital: Number(String(f.get("capital")).replace(/[$,]/g, "")) || 0 }); }}>
        <div className="two"><Input label="Your name" name="name" defaultValue={journal.userName} /><Input label="Starting capital ($)" name="capital" inputMode="decimal" defaultValue={journal.startingCapital} /></div>
        <div className="row"><Button variant="quiet">Save settings</Button></div>
      </form>
    </GlassCard>
  );
}

function Calendar({ month, setMonth, trades, account, notes, pick }: { month: string; setMonth: (m: string) => void; trades: Trade[]; account: string; notes: Record<string, string>; pick: (d: string) => void }) {
  const [y, m] = month.split("-").map(Number);
  const lead = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const move = (by: number) => setMonth(new Date(y, m - 1 + by, 15).toLocaleDateString("en-CA").slice(0, 7));
  const monthNet = stats(fills(trades.filter((t) => t.date.startsWith(month)), account)).net;
  return (
    <GlassCard>
      <div className="row between">
        <button className="icon" onClick={() => move(-1)} aria-label="Previous month">‹</button>
        <div className="center"><h2>{new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2><span className={`num ${tone(monthNet)}`}>{signed(monthNet)}</span></div>
        <button className="icon" onClick={() => move(1)} aria-label="Next month">›</button>
      </div>
      <div className="calendar">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="label center">{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const day = fills(trades.filter((t) => t.date === date), account);
          const net = stats(day).net;
          return (
            <button key={date} className={`day ${day.length ? tone(net) : ""}`} onClick={() => pick(date)}>
              <span>{i + 1}{notes[date]?.trim() ? " •" : ""}</span>
              {day.length > 0 && <b>{Math.abs(net) >= 1000 ? `${(net / 1000).toFixed(1)}k` : Math.round(net)}</b>}
            </button>
          );
        })}
      </div>
    </GlassCard>
  );
}

function group(list: Trade[], key: (t: Trade) => string) {
  const map = new Map<string, Trade[]>();
  for (const t of list) map.set(key(t), [...(map.get(key(t)) ?? []), t]);
  return [...map].map(([name, items]) => ({ name, ...stats(items) })).sort((a, b) => b.net - a.net);
}

function Breakdown({ title, rows }: { title: string; rows: ReturnType<typeof group> }) {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.net)));
  return (
    <GlassCard title={title}>
      {rows.length === 0 && <p className="empty">No trades yet.</p>}
      {rows.map((r) => (
        <div key={r.name} className="bar">
          <div className="row between"><span>{r.name} <small>{r.n} · {Math.round(r.winRate)}%</small></span><span className={`num ${tone(r.net)}`}>{signed(r.net)}</span></div>
          <progress className={tone(r.net)} max={max} value={Math.abs(r.net)} />
        </div>
      ))}
    </GlassCard>
  );
}
