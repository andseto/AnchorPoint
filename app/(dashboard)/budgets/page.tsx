import { BillForm, BudgetForm, Remove } from "@/components/Forms";
import { Capsule, Gauge } from "@/components/Glass";
import { GlassCard } from "@/components/GlassCard";
import { Icon } from "@/components/Activity";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";
import { isSpend, loadMoney } from "@/lib/data";
import { money, monthName, shortDate, today } from "@/lib/format";
import { loadBills, loadBudgets, nextDue } from "@/lib/plan";

export default async function BudgetsPage() {
  await requireUser();
  const now = today(), month = now.slice(0, 7);
  const [{ txns, finance }, budgets, bills] = await Promise.all([loadMoney(month), loadBudgets(), loadBills()]);
  const spentBy = new Map<string, number>();
  for (const t of txns) if (t.date.startsWith(month) && isSpend(t)) spentBy.set(t.category.toLowerCase(), (spentBy.get(t.category.toLowerCase()) ?? 0) + t.cents);
  const list = budgets.rows.map((b) => ({ ...b, spent: spentBy.get(b.category) ?? 0 })).sort((a, b) => b.spent / b.limit_cents - a.spent / a.limit_cents);
  const limit = list.reduce((a, b) => a + b.limit_cents, 0);
  const used = list.reduce((a, b) => a + b.spent, 0);
  const [y, m] = month.split("-").map(Number);
  const daysLeft = new Date(Date.UTC(y, m, 0)).getUTCDate() - Number(now.slice(8)) + 1;
  const unbudgeted = [...spentBy].filter(([c]) => !budgets.rows.some((b) => b.category === c)).sort((a, b) => b[1] - a[1]);
  const upcoming = bills.rows.map((b) => ({ ...b, due: nextDue(b.day, now) })).sort((a, b) => a.due.inDays - b.due.inDays);
  const monthly = bills.rows.reduce((a, b) => a + b.cents, 0);

  return (
    <>
      <header className="head"><div><h1>Budgets</h1><p>{monthName(month)} · {daysLeft} days left</p></div></header>
      {(!budgets.ready || !bills.ready) && <div className="error" role="alert">Run supabase/finance.sql in Supabase to turn on budgets and bills.</div>}
      {finance.errors.map((e) => <div key={e} className="error" role="alert">{e}</div>)}
      <div className="tiles">
        <StatTile label="Budgeted" cents={limit} icon="cash" />
        <StatTile label="Left to spend" cents={limit - used} icon="invest" tone={limit - used < 0 ? "down" : "up"} />
        <StatTile label="Safe per day" cents={Math.max(0, Math.floor((limit - used) / daysLeft))} icon="asset" />
        <StatTile label="Bills per month" cents={monthly} icon="debt" note={`${money(monthly * 12)} a year`} />
      </div>

      <div className="cols">
        <Gauge tone={used > limit ? "rose" : "mint"} label="Budget used" pct={limit ? (used / limit) * 100 : 0} detail={`${money(used)} of ${money(limit)}`} />
        <GlassCard title="Coming up">
          {upcoming.length === 0 && <p className="empty">No bills added yet.</p>}
          <ul className="list">
            {upcoming.slice(0, 5).map((b) => <li key={b.id}><div className="line hoverable"><Icon category="rent utilities" /><span className="grow"><b>{b.name}</b><small>{shortDate(b.due.date)}</small></span><span className="pill">{b.due.inDays === 0 ? "Today" : `${b.due.inDays}d`}</span><span className="num">{money(b.cents)}</span></div></li>)}
          </ul>
        </GlassCard>
      </div>

      <h2 className="section">Category budgets</h2>
      <div className="cols">
        {list.map((b) => {
          const pct = (b.spent / b.limit_cents) * 100;
          return (
            <GlassCard key={b.id}>
              <div className="row between"><div className="row"><Icon category={b.category} /><h2 className="cap">{b.category}</h2></div><span className="pill">{Math.round(pct)}%</span></div>
              <Capsule tone={pct > 100 ? "warn" : pct > 80 ? "gold" : ""} pct={pct} left={`${money(b.spent)} spent`} right={b.spent > b.limit_cents ? `${money(b.spent - b.limit_cents)} over` : `${money(b.limit_cents - b.spent)} left`} />
              <BudgetForm budget={b} />
              <Remove table="budgets" id={b.id} />
            </GlassCard>
          );
        })}
        <GlassCard title="Add a budget">
          {unbudgeted.length > 0 && <p>Unbudgeted this month: {unbudgeted.slice(0, 3).map(([c, v]) => `${c} (${money(v)})`).join(", ")}.</p>}
          <BudgetForm />
        </GlassCard>
      </div>

      <GlassCard title="Bills and subscriptions">
        <ul className="list">
          {bills.rows.map((b) => (
            <li key={b.id} className="manual">
              <div className="line"><span className="grow"><b>{b.name}</b><small>Day {b.day} of each month</small></span><span className="num">{money(b.cents)}</span></div>
              <BillForm bill={b} />
              <Remove table="bills" id={b.id} />
            </li>
          ))}
        </ul>
        <BillForm />
      </GlassCard>
    </>
  );
}
