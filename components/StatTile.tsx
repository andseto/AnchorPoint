import { GlassCard } from "./GlassCard";

export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <GlassCard>
      <div className="label">{label}</div>
      <div className="stat-value">{value}</div>
      {note && <div className="stat-note">{note}</div>}
    </GlassCard>
  );
}
