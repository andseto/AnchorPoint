import { GlassCard } from "@/components/GlassCard";
import { PageHeader } from "@/components/PageHeader";
import { StatTile } from "@/components/StatTile";
import { requireUser } from "@/lib/auth";

export default async function HomePage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Home" subtitle="Not synced yet" />
      <div className="tiles">
        <StatTile label="Net worth" value="—" />
        <StatTile label="Cash" value="—" />
        <StatTile label="Investments" value="—" />
        <StatTile label="Debt" value="—" />
      </div>
      <GlassCard title="No data yet">
        <p>Balances and the net worth chart appear once accounts are connected.</p>
      </GlassCard>
    </>
  );
}
