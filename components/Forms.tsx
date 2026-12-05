import { removeRow, saveEntry, saveManual } from "@/app/(dashboard)/actions";
import type { Manual } from "@/lib/data";
import { Button } from "./Button";
import { Input } from "./Input";

const dollars = (c?: number) => (c === undefined ? "" : (c / 100).toFixed(2));

function Select({ label, name, value, options }: { label: string; name: string; value?: string; options: string[][] }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <select className="input" name={name} defaultValue={value}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </label>
  );
}

export function Remove({ table, id }: { table: "manual_accounts" | "entries"; id: string }) {
  return (
    <form action={removeRow}>
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      <button className="textbtn danger">Delete</button>
    </form>
  );
}

export function ManualForm({ account }: { account?: Manual }) {
  return (
    <details className="drawer">
      <summary>{account ? "Edit" : "+ Add by hand"}</summary>
      <form action={saveManual} className="form">
        <input type="hidden" name="id" value={account?.id ?? ""} />
        <div className="two">
          <Input label="Name" name="name" defaultValue={account?.name} placeholder="Car, cash, loan…" required />
          <Select label="Type" name="kind" value={account?.kind} options={[["cash", "Cash"], ["investment", "Investment"], ["asset", "Other asset"], ["debt", "Debt"]]} />
          <Input label="Value ($)" name="amount" inputMode="decimal" defaultValue={dollars(account?.cents)} required />
        </div>
        <div className="row"><Button>Save</Button></div>
      </form>
    </details>
  );
}

export function EntryForm({ date }: { date: string }) {
  return (
    <form action={saveEntry} className="form" key={date}>
      <div className="two">
        <Input label="What" name="name" placeholder="Lunch" required />
        <Input label="Amount ($)" name="amount" inputMode="decimal" required />
        <Select label="Direction" name="direction" options={[["out", "Spent"], ["in", "Received"]]} />
        <Input label="Category" name="category" list="cats" />
        <Input label="Date" name="date" type="date" defaultValue={date} required />
      </div>
      <datalist id="cats">{["food and drink", "transportation", "entertainment", "general merchandise", "rent and utilities", "travel", "income"].map((c) => <option key={c} value={c} />)}</datalist>
      <div className="row"><Button>Add</Button></div>
    </form>
  );
}
