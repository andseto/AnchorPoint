import Link from "next/link";
import { money } from "@/lib/format";

/** A pill-shaped meter with its two figures written inside. */
export function Capsule({ pct, left, right, tone = "" }: { pct: number; left: string; right: string; tone?: string }) {
  return (
    <div className={`capsule ${tone}`}>
      <i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      <span>{left}</span>
      <span>{right}</span>
    </div>
  );
}

export function SpendBars({ days, month, todayDay }: { days: number[]; month: string; todayDay: number }) {
  const max = Math.max(1, ...days);
  return (
    <div className="ticks">
      {days.map((cents, i) => (
        <span key={i} title={`${month} ${i + 1}: ${money(cents)}`} className={i + 1 === todayDay ? "now" : i + 1 > todayDay ? "later" : ""}>
          <i style={{ height: `${Math.max(6, (cents / max) * 100)}%`, animationDelay: `${i * 18}ms` }} />
        </span>
      ))}
    </div>
  );
}

export function Gauge({ pct, label, detail, tone }: { pct: number; label: string; detail: string; tone: "mint" | "rose" }) {
  const shown = Math.max(0, Math.min(100, pct));
  return (
    <section className="card gauge">
      <svg viewBox="0 0 120 120" role="img" aria-label={`${label}: ${Math.round(pct)}%`}>
        <circle className="rail" cx="60" cy="60" r="50" pathLength={100} strokeDasharray="75 100" />
        {shown > 0 && <circle className={`fill ${tone}`} cx="60" cy="60" r="50" pathLength={100} strokeDasharray={`${shown * 0.75} 100`} />}
        <text x="60" y="66" textAnchor="middle">{Math.round(pct)}%</text>
      </svg>
      <b>{label}</b>
      <small>{detail}</small>
    </section>
  );
}

const ACTIONS = [
  { href: "/spending", label: "Add spend", d: "M12 4v16M16 8c-1-2-8-2.500-8 1s8 2.500 8 6-7 3-8 1" },
  { href: "/accounts", label: "Add account", d: "M12 5v14M5 12h14" },
  { href: "#goals", label: "Goals", d: "M5 21V4h11l-2 4 2 4H5" },
  { href: "/setup", label: "Connect", d: "M7 17L17 7M9 7h8v8" },
];

export function Actions() {
  return (
    <nav className="actions" aria-label="Quick actions">
      {ACTIONS.map((a) => (
        <Link key={a.label} href={a.href}>
          <span><svg viewBox="0 0 24 24" aria-hidden><path d={a.d} /></svg></span>
          {a.label}
        </Link>
      ))}
    </nav>
  );
}
