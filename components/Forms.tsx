import { removeRow, saveBill, saveBudget, saveEntry, saveHolding, saveManual } from "@/app/(dashboard)/actions";
import type { Manual } from "@/lib/data";
import type { Bill, Budget, OwnHolding } from "@/lib/plan";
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

export function Remove({ table, id }: { table: "manual_accounts" | "entries" | "budgets" | "bills" | "holdings"; id: string }) {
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

export const CATEGORIES = ["food and drink", "transportation", "entertainment", "general merchandise", "rent and utilities", "travel", "medical", "personal care", "general services", "other"];

export function BudgetForm({ budget }: { budget?: Budget }) {
  return (
    <details className="drawer">
      <summary>{budget ? "Edit limit" : "+ New budget"}</summary>
      <form action={saveBudget} className="form">
        <div className="two">
          <Input label="Category" name="category" list="budget-cats" defaultValue={budget?.category} readOnly={Boolean(budget)} required />
          <Input label="Monthly limit ($)" name="limit" inputMode="decimal" defaultValue={dollars(budget?.limit_cents)} required />
        </div>
        <datalist id="budget-cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
        <div className="row"><Button>Save budget</Button></div>
      </form>
    </details>
  );
}

export function BillForm({ bill }: { bill?: Bill }) {
  return (
    <details className="drawer">
      <summary>{bill ? "Edit" : "+ Add bill or subscription"}</summary>
      <form action={saveBill} className="form">
        <input type="hidden" name="id" value={bill?.id ?? ""} />
        <div className="two">
          <Input label="Name" name="name" defaultValue={bill?.name} placeholder="Phone" required />
          <Input label="Amount ($)" name="amount" inputMode="decimal" defaultValue={dollars(bill?.cents)} required />
          <Input label="Day of month" name="day" type="number" min={1} max={31} defaultValue={bill?.day} required />
        </div>
        <div className="row"><Button>Save bill</Button></div>
      </form>
    </details>
  );
}

export function HoldingForm({ holding }: { holding?: OwnHolding }) {
  return (
    <details className="drawer">
      <summary>{holding ? "Edit" : "+ Add holding by hand"}</summary>
      <form action={saveHolding} className="form">
        <input type="hidden" name="id" value={holding?.id ?? ""} />
        <div className="two">
          <Input label="Symbol" name="symbol" defaultValue={holding?.symbol} placeholder="VOO" required />
          <Input label="Name (optional)" name="name" defaultValue={holding?.name} />
          <Input label="Units" name="units" inputMode="decimal" pattern="[0-9]*[.]?[0-9]+" defaultValue={holding ? Number(holding.units) : undefined} required />
          <Input label="Price per unit ($)" name="price" inputMode="decimal" defaultValue={dollars(holding?.price_cents)} required />
          <Input label="Average cost per unit ($)" name="cost" inputMode="decimal" defaultValue={holding?.cost_cents ? dollars(holding.cost_cents) : ""} />
        </div>
        <div className="row"><Button>Save holding</Button></div>
      </form>
    </details>
  );
}
