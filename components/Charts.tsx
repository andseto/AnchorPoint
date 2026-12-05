import { money, shortDate } from "@/lib/format";

export function LineChart({ points }: { points: { date: string; cents: number }[] }) {
  if (points.length < 2) return <p className="empty">Your net worth is saved each day you open this page. The line appears after the second day.</p>;
  const values = points.map((p) => p.cents);
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const first = Date.parse(points[0].date), width = Date.parse(points[points.length - 1].date) - first || 1;
  const line = points.map((p) => `${(((Date.parse(p.date) - first) / width) * 600).toFixed(1)},${(190 - ((p.cents - min) / span) * 180).toFixed(1)}`).join(" ");
  return (
    <figure className="figure">
      <div className="row between"><small>High {money(max)}</small><small>Low {money(min)}</small></div>
      <svg className="chart" viewBox="0 0 600 200" preserveAspectRatio="none" role="img" aria-label={`Net worth from ${money(values[0])} to ${money(values[values.length - 1])}`}>
        <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".25" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
        <polygon points={`0,200 ${line} 600,200`} fill="url(#fade)" />
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="row between"><small>{shortDate(points[0].date)}</small><small>{shortDate(points[points.length - 1].date)}</small></div>
    </figure>
  );
}

const COLORS = ["#5b5bf0", "#12a37a", "#f0a13a", "#e0527a", "#3aa7e0"];

export function Donut({ parts }: { parts: { name: string; cents: number }[] }) {
  const shown = parts.filter((p) => p.cents > 0);
  const total = shown.reduce((a, p) => a + p.cents, 0);
  if (!total) return <p className="empty">Nothing to show yet.</p>;
  let used = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 42 42" aria-hidden>
        {shown.map((p, i) => {
          const share = (p.cents / total) * 100;
          const circle = <circle key={p.name} cx="21" cy="21" r="15.915" fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="6" strokeDasharray={`${share} ${100 - share}`} strokeDashoffset={25 - used} />;
          used += share;
          return circle;
        })}
      </svg>
      <ul>
        {shown.map((p, i) => (
          <li key={p.name}><svg className="dot" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill={COLORS[i % COLORS.length]} /></svg><span className="grow cap">{p.name}</span><span className="num">{money(p.cents)}</span><small>{Math.round((p.cents / total) * 100)}%</small></li>
        ))}
      </ul>
    </div>
  );
}
