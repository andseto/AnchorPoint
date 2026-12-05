import { GlassCard } from "@/components/GlassCard";
import { PageHeader } from "@/components/PageHeader";
import { requireUser } from "@/lib/auth";

export default async function SpendingPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Spending" />
      <GlassCard title="No transactions yet">
        <p>Spending appears after the first bank sync.</p>
      </GlassCard>
    </>
  );
}
