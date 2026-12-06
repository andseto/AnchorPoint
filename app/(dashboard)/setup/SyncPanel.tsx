"use client";

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { resync } from "./actions";

export function SyncPanel({ connected }: { connected: boolean }) {
  const [state, action, pending] = useActionState(resync, {});
  return (
    <form action={action} className="form">
      <p>Resync your connections and save today&apos;s totals. Banks are asked for current balances, which can take up to a minute. With Plaid Production keys, Plaid may charge you for each of these checks.</p>
      {!connected && <p>Add keys below first. Accounts you enter by hand do not need refreshing.</p>}
      {state.error && <div className="error" role="alert">{state.error}</div>}
      {state.lines && (
        <div className="stack" role="status">
          {state.lines.length === 0 && <div className="notice">Nothing is connected yet.</div>}
          {state.lines.map((l, i) => <div key={i} className={l.ok ? "notice" : "error"}>{l.name}: {l.text}</div>)}
          <small>Last refreshed at {state.at}.</small>
        </div>
      )}
      <div className="row"><Button disabled={pending || !connected}>{pending ? "Refreshing…" : "Refresh now"}</Button></div>
    </form>
  );
}
