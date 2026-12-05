import { GlassCard } from "@/components/GlassCard";
import { PageHeader } from "@/components/PageHeader";
import { requireUser } from "@/lib/auth";

export default async function HobbiesPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Hobbies" />
      <GlassCard title="To be designed">
        <p>Nothing here yet.</p>
      </GlassCard>
    </>
  );
}
