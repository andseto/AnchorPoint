"use client";

import { useState } from "react";
import { Icon } from "@/components/Activity";
import { EntryForm, Remove } from "@/components/Forms";
import { GlassCard } from "@/components/GlassCard";
import type { Txn } from "@/lib/finance";
import { shortDate, signed, tone } from "@/lib/format";

type Day = { spent: number; received: number };

export function SpendingView({ month, today, txns, days }: { month: string; today: string; txns: Txn[]; days: Record<string, Day> }) {
  const [selected, setSelected] = useState<string | null>(today.startsWith(month) ? today : null);
  const [search, setSearch] = useState("");
  const [y, m] = month.split("-").map(Number);
  const lead = new Date(y, m - 1, 1).getDay();
  const count = new Date(y, m, 0).getDate();
  const peak = Math.max(1, ...Object.values(days).map((d) => d.spent));
  const q = search.trim().toLowerCase();
  const list = txns.filter((t) => (q ? `${t.name} ${t.category}`.toLowerCase().includes(q) : !selected || t.date === selected));
  const short = (c: number) => (c >= 100000 ? `$${(c / 100000).toFixed(1)}k` : `$${Math.round(c / 100)}`);

  return (
    <>
      <GlassCard>
        <div className="calendar">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <span key={d} className="label center">{d}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
          {Array.from({ length: count }, (_, i) => {
            const date = `${month}-${String(i + 1).padStart(2, "0")}`;
            const d = days[date];
            const heat = d?.spent ? Math.ceil((d.spent / peak) * 4) : 0;
            return (
              <button key={date} className={`day heat-${heat}${date === today ? " now" : ""}`} aria-pressed={selected === date} onClick={() => { setSearch(""); setSelected(selected === date ? null : date); }}>
                <span>{i + 1}</span>
                {d?.spent ? <b>{short(d.spent)}</b> : null}
                {d?.received ? <b className="up">+{short(d.received)}</b> : null}
              </button>
            );
          })}
        </div>
      </GlassCard>

      <GlassCard>
        <div className="row between wrap">
          <h2>{q ? "Search results" : selected ? shortDate(selected) : "All activity this month"}</h2>
          <input className="input narrow" placeholder="Search this month" aria-label="Search this month" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {list.length === 0 && <p className="empty">Nothing here.</p>}
        <ul className="list">
          {list.map((t) => (
            <li key={t.id}>
              <div className="line hoverable"><Icon category={t.category} /><span className="grow"><b>{t.name}</b><small>{shortDate(t.date)} · <span className="cap">{t.category}</span>{t.pending && " · pending"}</small></span><span className={`num ${tone(-t.cents)}`}>{signed(-t.cents)}</span></div>
              {t.manual && <Remove table="entries" id={t.id} />}
            </li>
          ))}
        </ul>
        {selected && !q && <button className="textbtn" onClick={() => setSelected(null)}>Show the whole month</button>}
      </GlassCard>

      <GlassCard title="Add cash or anything your bank misses">
        <EntryForm date={selected ?? (today.startsWith(month) ? today : `${month}-01`)} />
        <p>Entries you add here count in the calendar and totals. They do not change account balances.</p>
      </GlassCard>
    </>
  );
}
