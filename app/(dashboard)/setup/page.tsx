import Link from "next/link";
import { GlassCard } from "@/components/GlassCard";
import { PageHeader } from "@/components/PageHeader";
import { requireUser } from "@/lib/auth";
import { savedKeys } from "@/lib/keys";
import { KeyForm } from "./KeyForm";

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return <a className="link" href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export default async function SetupPage() {
  await requireUser();
  const keys = await savedKeys();
  const hint = (provider: string) => keys?.find((k) => k.provider === provider)?.client_id_hint;
  return (
    <>
      <PageHeader title="Set up your account" subtitle="Add your own keys. You can do either one, or both." />
      {!keys && <div className="error" role="alert">Key storage is not set up on this site yet.</div>}
      <GlassCard title="1. Banks and cards (Plaid)">
        <ol className="steps">
          <li>Create an account at <Out href="https://dashboard.plaid.com/signup">dashboard.plaid.com/signup</Out> and turn on two-factor authentication.</li>
          <li>In the Plaid dashboard, open <Out href="https://dashboard.plaid.com/developers/keys">Developers, then Keys</Out>.</li>
          <li>Copy your client ID and a secret. Start with the Sandbox secret to try it with fake data.</li>
        </ol>
        <KeyForm provider="plaid" name="Plaid" secretLabel="Secret" savedHint={hint("plaid")} />
      </GlassCard>
      <GlassCard title="2. Fidelity and other brokerages (SnapTrade)">
        <ol className="steps">
          <li>Create a Personal account at <Out href="https://dashboard.snaptrade.com/home">dashboard.snaptrade.com</Out> and verify your email.</li>
          <li>Turn on two-factor authentication.</li>
          <li>Create a key on the <Out href="https://dashboard.snaptrade.com/api-key">API Key page</Out>.</li>
          <li>Copy the client ID and consumer key. SnapTrade advises against giving these to other apps.</li>
        </ol>
        <KeyForm provider="snaptrade" name="SnapTrade" secretLabel="Consumer key" savedHint={hint("snaptrade")} />
      </GlassCard>
      <p><Link className="link" href="/">Go to your dashboard</Link></p>
    </>
  );
}
