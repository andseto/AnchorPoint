import { GlassCard } from "@/components/GlassCard";
import { PageHeader } from "@/components/PageHeader";
import { requireUser } from "@/lib/auth";

export default async function AccountsPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Accounts" />
      <GlassCard title="No accounts yet">
        <p>Linked banks and brokerages will be listed here.</p>
      </GlassCard>
    </>
  );
}
