import { money, signed, tone } from "@/lib/format";

export function CashFlow({ months }: { months: { month: string; income: number; spent: number }[] }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.spent]));
  const name = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString("en-US", { month: "short" });
  return (
    <>
      <div className="flowbars">
        {months.map((m) => (
          <div key={m.month}>
            <div className="pair">
              <i className="in" style={{ height: `${(m.income / max) * 100}%` }} title={`Received ${money(m.income)}`} />
              <i className="out" style={{ height: `${(m.spent / max) * 100}%` }} title={`Spent ${money(m.spent)}`} />
            </div>
            <b>{name(m.month)}</b>
            <small className={tone(m.income - m.spent)}>{m.income || m.spent ? signed(m.income - m.spent) : "—"}</small>
          </div>
        ))}
      </div>
      <div className="row legend"><span><i className="in" />Received</span><span><i className="out" />Spent</span></div>
    </>
  );
}
