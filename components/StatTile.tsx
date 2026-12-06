import { CountUp } from "./CountUp";

const ICONS = {
  cash: "M3 7h18v11H3zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  invest: "M3 17l6-6 4 4 8-8M15 7h6v6",
  asset: "M3 11l9-8 9 8M5 10v10h14V10",
  debt: "M3 6h18v13H3zM3 10h18",
};

type Props = { label: string; value?: string; cents?: number; note?: string; tone?: string; icon?: keyof typeof ICONS };

export function StatTile({ label, value, cents, note, tone = "", icon }: Props) {
  return (
    <section className="card tile">
      <div className="row between">
        <div className="label">{label}</div>
        {icon && <span className={`icon-tile ${icon}`} aria-hidden><svg viewBox="0 0 24 24"><path d={ICONS[icon]} /></svg></span>}
      </div>
      <div className={`stat-value ${tone}`}>{cents === undefined ? value : <CountUp cents={cents} />}</div>
      {note && <div className="stat-note">{note}</div>}
    </section>
  );
}
