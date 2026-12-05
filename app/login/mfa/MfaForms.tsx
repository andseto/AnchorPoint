"use client";

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { startEnroll, verifyCode, type EnrollState } from "../actions";

export function CodeForm({ factorId }: { factorId: string }) {
  const [state, action, pending] = useActionState(verifyCode, {});
  return (
    <form action={action}>
      <input type="hidden" name="factorId" value={factorId} />
      <Input label="6-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus />
      {state.error && <div className="error" role="alert">{state.error}</div>}
      <Button disabled={pending}>{pending ? "Checking…" : "Verify"}</Button>
    </form>
  );
}

export function EnrollForm() {
  const [state, action, pending] = useActionState<EnrollState>(startEnroll, {});
  if (!state.factorId) {
    return (
      <form action={action}>
        <p>This account has no authenticator app yet. Set one up to continue.</p>
        {state.error && <div className="error" role="alert">{state.error}</div>}
        <Button disabled={pending}>{pending ? "Starting…" : "Set up authenticator"}</Button>
      </form>
    );
  }
  return (
    <>
      <p>Scan this with your authenticator app, then enter the code it shows.</p>
      <img className="qr" src={state.qr} alt="Authenticator QR code" />
      <p className="secret">{state.secret}</p>
      <CodeForm factorId={state.factorId} />
    </>
  );
}
