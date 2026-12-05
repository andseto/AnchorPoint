"use client";

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { removeKey, savePlaid, saveSnaptrade } from "./actions";

type Props = { provider: "plaid" | "snaptrade"; name: string; secretLabel: string; savedHint?: string };

export function KeyForm({ provider, name, secretLabel, savedHint }: Props) {
  const [state, action, pending] = useActionState(provider === "plaid" ? savePlaid : saveSnaptrade, {});
  if (savedHint) {
    return (
      <form action={removeKey} className="form">
        <div className="notice" role="status">{name} keys saved and verified (client ID ending {savedHint}).</div>
        <input type="hidden" name="provider" value={provider} />
        <Button variant="quiet">Remove keys</Button>
      </form>
    );
  }
  return (
    <form action={action} className="form">
      <Input label="Client ID" name="clientId" autoComplete="off" spellCheck={false} required />
      <Input label={secretLabel} name="secret" type="password" autoComplete="new-password" required />
      {provider === "plaid" && (
        <label className="field">
          <span className="label">Which secret is this?</span>
          <select name="env" className="input" defaultValue="sandbox">
            <option value="sandbox">Sandbox (fake test data)</option>
            <option value="production">Production (real accounts)</option>
          </select>
        </label>
      )}
      <label className="check">
        <input type="checkbox" name="accept" required />
        <span>I am giving this site my own {name} keys. {name}&apos;s terms may not allow sharing them with another app, and I accept that risk.</span>
      </label>
      {state.error && <div className="error" role="alert">{state.error}</div>}
      <Button disabled={pending}>{pending ? "Checking…" : "Check and save"}</Button>
    </form>
  );
}
