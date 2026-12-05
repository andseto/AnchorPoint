export function GlassCard({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="glass card">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
