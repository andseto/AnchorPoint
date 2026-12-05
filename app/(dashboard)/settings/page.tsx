import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { Button } from "@/components/Button";
import { GlassCard } from "@/components/GlassCard";
import { PageHeader } from "@/components/PageHeader";
import { requireUser } from "@/lib/auth";

export default async function SettingsPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Settings" />
      <GlassCard title="Connections">
        <p><Link className="link" href="/setup">Add or remove your Plaid and SnapTrade keys</Link></p>
      </GlassCard>
      <GlassCard title="Session">
        <form action={signOut}>
          <Button variant="quiet">Sign out</Button>
        </form>
      </GlassCard>
    </>
  );
}
