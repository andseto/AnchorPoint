import { GlassCard } from "@/components/GlassCard";
import { PageHeader } from "@/components/PageHeader";
import { requireUser } from "@/lib/auth";

export default async function InvestmentsPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Investments" />
      <GlassCard title="No holdings yet">
        <p>Holdings appear after the first brokerage sync.</p>
      </GlassCard>
    </>
  );
}
