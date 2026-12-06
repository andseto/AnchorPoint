import Link from "next/link";
import type { Alert, safeToSpend } from "@/lib/insights";
import { money } from "@/lib/format";
import { Icon } from "./Activity";

const WHERE = { budget: "/budgets", bill: "/budgets", card: "/accounts", charge: "/spending" };
const ICON = { budget: "general merchandise", bill: "rent utilities", card: "transportation", charge: "entertainment" };

export function Attention({ items }: { items: Alert[] }) {
  return (
    <section className="card">
      <div className="row between"><h2>Needs attention</h2>{items.length > 0 && <span className="pill">{items.length}</span>}</div>
      {items.length === 0 && <p className="empty">Nothing needs attention right now.</p>}
      <ul className="alerts">
        {items.slice(0, 6).map((a) => (
          <li key={`${a.kind}-${a.id}`}>
            <Link href={WHERE[a.kind]} className={a.urgent ? "urgent" : ""}>
              <Icon category={ICON[a.kind]} />
              <span className="grow"><b className="cap">{a.title}</b><small>{a.detail}</small></span>
              <span className="num">{money(a.cents)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {items.length > 6 && <small>And {items.length - 6} more.</small>}
    </section>
  );
}

export function SafeToSpend({ cash, figures }: { cash: number; figures: ReturnType<typeof safeToSpend> }) {
  const { safe, owed, bills, saving, perDay, daysLeft } = figures;
  return (
    <section className="card">
      <span className="label">Safe to spend</span>
      <div className={`big-number ${safe < 0 ? "down" : ""}`}>{money(safe)}</div>
      <p>{safe > 0 ? <>About <span className="num">{money(perDay)}</span> a day for the next {daysLeft} {daysLeft === 1 ? "day" : "days"}.</> : "Bills and goals need more than the cash on hand."}</p>
      <dl className="sums">
        <div><dt>Cash</dt><dd className="num">{money(cash)}</dd></div>
        <div><dt>Bills still due this month ({bills})</dt><dd className="num">−{money(owed)}</dd></div>
        <div><dt>Set aside for savings goals</dt><dd className="num">−{money(saving)}</dd></div>
      </dl>
      <small>Card balances are not subtracted.</small>
    </section>
  );
}
