"use client";

import { useState } from "react";
import { money, shortDate, signed, tone } from "@/lib/format";

/** With `headline`, the figure above the line is that amount until a point on the line is picked. */
export function LineChart({ points, headline, period, empty }: { points: { date: string; cents: number }[]; headline?: number; period?: string; empty?: string }) {
  const [at, setAt] = useState<number | null>(null);
  if (points.length < 2) {
    return (
      <div className="figure">
        {headline !== undefined && <div className="readout big"><strong>{money(headline)}</strong></div>}
        <p className="empty">{empty ?? "Your net worth is saved each day you open this page. The line appears after the second day."}</p>
      </div>
    );
  }
  const values = points.map((p) => p.cents);
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const first = Date.parse(points[0].date), width = Date.parse(points[points.length - 1].date) - first || 1;
  const xy = points.map((p) => ({ x: ((Date.parse(p.date) - first) / width) * 100, y: 92 - ((p.cents - min) / span) * 84 }));
  const line = xy.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
  const move = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    setAt(xy.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(xy[best].x - x) ? i : best), 0));
  };
  const i = at ?? points.length - 1;
  const diff = points[i].cents - points[0].cents;
  return (
    <figure className="figure" key={`${points[0].date}-${points.length}`}>
      <figcaption className={`readout${headline === undefined ? "" : " big"}`}>
        <strong>{money(at === null && headline !== undefined ? headline : points[i].cents)}</strong>
        <span className={`delta ${tone(diff)}`}>{signed(diff)}{points[0].cents > 0 && ` · ${((diff / points[0].cents) * 100).toFixed(1)}%`}</span>
        <small>{at === null && period ? period : shortDate(points[i].date)}</small>
      </figcaption>
      <div className="plot" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`Net worth from ${money(values[0])} to ${money(values[values.length - 1])}`}>
          <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c7ff5" stopOpacity=".35" /><stop offset="1" stopColor="#7c7ff5" stopOpacity="0" /></linearGradient></defs>
          {[8, 50, 92].map((y) => <line key={y} className="grid" x1="0" x2="100" y1={y} y2={y} vectorEffect="non-scaling-stroke" />)}
          <path className="area" d={`${line} L100,100 L0,100 Z`} fill="url(#fade)" />
          <path className="trace" d={line} fill="none" stroke="#5b5bf0" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        {at !== null && <span className="cross" style={{ left: `${xy[i].x}%` }} />}
        <span className={`marker${at === null ? " pulse" : ""}`} style={{ left: `${xy[i].x}%`, top: `${xy[i].y}%` }} />
      </div>
      <div className="row between"><small>{shortDate(points[0].date)}</small><small>Low {money(min)} · High {money(max)}</small><small>{shortDate(points[points.length - 1].date)}</small></div>
    </figure>
  );
}

const COLORS = ["#ffffff", "#8ff0c6", "#ffd36a", "#ffadc0", "#a9cdff"];

export function Donut({ parts, label = "Total assets" }: { parts: { name: string; cents: number }[]; label?: string }) {
  const [over, setOver] = useState<number | null>(null);
  const shown = parts.filter((p) => p.cents > 0);
  const total = shown.reduce((a, p) => a + p.cents, 0);
  if (!total) return <p className="empty">Nothing to show yet.</p>;
  let used = 0;
  const focus = over === null ? null : shown[over];
  return (
    <div className="donut">
      <div className="ring">
        <svg viewBox="0 0 42 42" aria-hidden>
          {shown.map((p, i) => {
            const share = (p.cents / total) * 100;
            const offset = 25 - used;
            used += share;
            return <circle key={p.name} className={over === i ? "on" : over === null ? "" : "off"} onPointerEnter={() => setOver(i)} onPointerLeave={() => setOver(null)} cx="21" cy="21" r="15.915" fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="5" strokeDasharray={`${Math.max(0, share - 0.8)} ${100 - Math.max(0, share - 0.8)}`} strokeDashoffset={offset} />;
          })}
        </svg>
        <div><small className="cap">{focus?.name ?? label}</small><b>{money(focus?.cents ?? total)}</b></div>
      </div>
      <ul>
        {shown.map((p, i) => (
          <li key={p.name} className={over === i ? "on" : ""} onPointerEnter={() => setOver(i)} onPointerLeave={() => setOver(null)}>
            <svg className="dot" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill={COLORS[i % COLORS.length]} /></svg><span className="grow cap">{p.name}</span><span className="num">{money(p.cents)}</span><small>{Math.round((p.cents / total) * 100)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
