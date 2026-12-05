"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import type { Account, Entry, Goal, Op, Trade } from "@/lib/journal";

type Save = (op: Op) => Promise<boolean>;
type Props<T> = { item?: T; save: Save; close: () => void };

export const today = () => new Date().toLocaleDateString("en-CA");
const newId = (p: string) => p + Date.now().toString(36);
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(text(f, k).replace(/[$,]/g, "")) || 0;

async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.75);
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal card" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row between">
          <h2>{title}</h2>
          <button type="button" className="icon" onClick={close} aria-label="Close">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Select({ label, name, value, options }: { label: string; name: string; value?: string; options: string[][] }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <select className="input" name={name} defaultValue={value}>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}

function Shell({ build, save, close, remove, children }: { build: (f: FormData) => Op; save: Save; close: () => void; remove?: Op; children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const run = async (op: Op) => {
    setBusy(true);
    if (await save(op)) close();
    else setBusy(false);
  };
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); void run(build(new FormData(e.currentTarget))); }}>
      {children}
      <div className="row between">
        {remove ? <Button type="button" variant="quiet" disabled={busy} onClick={() => (sure ? void run(remove) : setSure(true))}>{sure ? "Confirm delete" : "Delete"}</Button> : <span />}
        <Button disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}

function Picture({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="field">
      <span className="label">Image (optional)</span>
      <input className="input" type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) onChange(await shrink(f)); }} />
      {value && <span className="row"><img className="thumb" src={value} alt="Attached" /><button type="button" className="textbtn" onClick={() => onChange("")}>Remove image</button></span>}
    </label>
  );
}

export function TradeForm({ item, save, close, accounts }: Props<Trade> & { accounts: Account[] }) {
  const [img, setImg] = useState(item?.img ?? "");
  return (
    <Modal title={item ? "Edit trade" : "Log a trade"} close={close}>
      <Shell save={save} close={close} remove={item && { type: "remove", collection: "trades", id: item.id }}
        build={(f) => ({ type: "upsert", collection: "trades", item: { ...item, id: item?.id ?? newId("t"), date: text(f, "date"), ticker: text(f, "ticker").toUpperCase(), dir: text(f, "dir"), pnl: num(f, "pnl"), r: text(f, "r") ? num(f, "r") : null, setup: text(f, "setup"), note: text(f, "note"), accounts: f.getAll("account").map(String), img } as Trade })}>
        <div className="two">
          <Input label="Asset" name="ticker" defaultValue={item?.ticker} placeholder="NQ" list="tickers" required />
          <Input label="Date" name="date" type="date" defaultValue={item?.date ?? today()} required />
          <Select label="Direction" name="dir" value={item?.dir} options={[["LONG", "Long"], ["SHORT", "Short"]]} />
          <Input label="Setup" name="setup" defaultValue={item?.setup} list="setups" />
          <Input label="Net P&L ($, per account)" name="pnl" inputMode="decimal" defaultValue={item?.pnl} pattern="-?[$0-9,.]+" required />
          <Input label="R multiple" name="r" inputMode="decimal" defaultValue={item?.r ?? ""} pattern="-?[0-9.]+" />
        </div>
        <datalist id="tickers">{["NQ", "ES", "MNQ", "MES", "XAUUSD", "EURUSD"].map((v) => <option key={v} value={v} />)}</datalist>
        <datalist id="setups">{["Breakout", "Liquidity Sweep", "Mean Reversion", "Trend Continuation", "Opening Range", "Reversal"].map((v) => <option key={v} value={v} />)}</datalist>
        {accounts.length > 0 && (
          <div className="field">
            <span className="label">Accounts</span>
            <div className="row wrap">
              {accounts.map((a) => <label key={a.id} className="check"><input type="checkbox" name="account" value={a.id} defaultChecked={item?.accounts.includes(a.id)} /><span>{a.name}</span></label>)}
            </div>
          </div>
        )}
        <label className="field"><span className="label">Notes</span><textarea className="input" name="note" rows={3} defaultValue={item?.note} /></label>
        <Picture value={img} onChange={setImg} />
      </Shell>
    </Modal>
  );
}

export function EntryForm({ item, save, close }: Props<Entry>) {
  return (
    <Modal title={item ? "Edit entry" : "Payout or expense"} close={close}>
      <Shell save={save} close={close} remove={item && { type: "remove", collection: "ledger", id: item.id }}
        build={(f) => ({ type: "upsert", collection: "ledger", item: { id: item?.id ?? newId("l"), type: text(f, "type"), date: text(f, "date"), amount: Math.abs(num(f, "amount")), category: text(f, "category"), note: text(f, "note") } as Entry })}>
        <div className="two">
          <Select label="Type" name="type" value={item?.type} options={[["payout", "Payout"], ["expense", "Expense"]]} />
          <Input label="Amount ($)" name="amount" inputMode="decimal" defaultValue={item?.amount} pattern="[$0-9,.]+" required />
          <Input label="Date" name="date" type="date" defaultValue={item?.date ?? today()} required />
          <Input label="Category" name="category" defaultValue={item?.category} list="cats" required />
        </div>
        <datalist id="cats">{["Prop payout", "Broker withdrawal", "Evaluation fee", "Data feed", "Software", "Education", "Other"].map((v) => <option key={v} value={v} />)}</datalist>
        <Input label="Note" name="note" defaultValue={item?.note} />
      </Shell>
    </Modal>
  );
}

export function GoalForm({ item, save, close }: Props<Goal>) {
  const [img, setImg] = useState(item?.img ?? "");
  return (
    <Modal title={item ? "Edit goal" : "New goal"} close={close}>
      <Shell save={save} close={close} remove={item && { type: "remove", collection: "goals", id: item.id }}
        build={(f) => ({ type: "upsert", collection: "goals", item: { id: item?.id ?? newId("g"), category: text(f, "category"), title: text(f, "title"), target: Math.abs(num(f, "target")), source: text(f, "source"), current: num(f, "current"), img } as Goal })}>
        <Input label="Title" name="title" defaultValue={item?.title} required />
        <div className="two">
          <Select label="Category" name="category" value={item?.category} options={["MAIN GOAL", "PERSONAL TARGET", "FUNDED TARGET", "PAYOUT MILESTONE"].map((v) => [v, v])} />
          <Input label="Target ($)" name="target" inputMode="decimal" defaultValue={item?.target} required />
          <Select label="Tracks" name="source" value={item?.source} options={[["netpayouts", "Net payouts"], ["balance", "Account balance"], ["pnl", "Net trade P&L"], ["manual", "Manual"]]} />
          <Input label="Current, if manual ($)" name="current" inputMode="decimal" defaultValue={item?.current} />
        </div>
        <Picture value={img} onChange={setImg} />
      </Shell>
    </Modal>
  );
}

export function AccountForm({ item, save, close }: Props<Account>) {
  return (
    <Modal title={item ? "Edit account" : "New trading account"} close={close}>
      <Shell save={save} close={close} remove={item && { type: "remove", collection: "accounts", id: item.id }}
        build={(f) => ({ type: "upsert", collection: "accounts", item: { id: item?.id ?? newId("a"), name: text(f, "name"), short: (text(f, "short") || text(f, "name").split(/\s+/)[0]).toUpperCase().slice(0, 10), size: num(f, "size"), color: text(f, "color") } as Account })}>
        <Input label="Name" name="name" defaultValue={item?.name} required />
        <div className="two">
          <Input label="Short tag" name="short" defaultValue={item?.short} />
          <Input label="Account size ($)" name="size" inputMode="decimal" defaultValue={item?.size} />
          <Input label="Colour" name="color" type="color" defaultValue={item?.color ?? "#6366f1"} />
        </div>
      </Shell>
    </Modal>
  );
}
