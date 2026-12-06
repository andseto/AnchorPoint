export default function Loading() {
  return (
    <div className="stack" role="status" aria-label="Loading">
      <div className="skeleton title" />
      <div className="skeleton big" />
      <div className="tiles">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton small" />)}</div>
      <div className="skeleton big" />
    </div>
  );
}
