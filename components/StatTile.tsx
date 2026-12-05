import { GlassCard } from "./GlassCard";

export function StatTile({ label, value, note, tone = "" }: { label: string; value: string; note?: string; tone?: string }) {
  return (
    <GlassCard>
      <div className="label">{label}</div>
      <div className={`stat-value ${tone}`}>{value}</div>
      {note && <div className="stat-note">{note}</div>}
    </GlassCard>
  );
}
