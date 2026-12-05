export function LineChart({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return <p className="empty">Nothing to chart yet.</p>;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * 600).toFixed(1)},${(170 - ((v - min) / span) * 160).toFixed(1)}`).join(" ");
  return (
    <svg className="chart" viewBox="0 0 600 180" preserveAspectRatio="none" role="img" aria-label={label}>
      <defs>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,180 ${pts} 600,180`} fill="url(#fade)" />
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}
