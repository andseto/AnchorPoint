"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/Button";
import { finishLink, startLink } from "./actions";

type Meta = { institution: { institution_id: string; name: string } | null };
type PlaidLink = { create(o: { token: string; onSuccess: (t: string, m: Meta) => void; onExit: () => void }): { open(): void } };

// Plaid requires Link to be loaded from their own domain.
function loadPlaid(): Promise<PlaidLink> {
  const w = window as unknown as { Plaid?: PlaidLink };
  if (w.Plaid) return Promise.resolve(w.Plaid);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.plaid.com/link/v2/stable/link-initialize.js";
    s.onload = () => (w.Plaid ? resolve(w.Plaid) : reject(new Error("missing")));
    s.onerror = () => { s.remove(); reject(new Error("blocked")); };
    document.head.appendChild(s);
  });
}

export function ConnectBank() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fail = (m: string) => { setError(m); setBusy(false); };

  const connect = async () => {
    setBusy(true);
    setError("");
    try {
      const [{ token, error }, Plaid] = await Promise.all([startLink(), loadPlaid()]);
      if (!token) return fail(error ?? "Could not start.");
      Plaid.create({
        token,
        onExit: () => setBusy(false),
        onSuccess: async (publicToken, meta) => {
          const res = await finishLink(publicToken, meta.institution?.institution_id ?? "unknown", meta.institution?.name ?? "Bank");
          if (res.error) return fail(res.error);
          setBusy(false);
          router.refresh();
        },
      }).open();
    } catch {
      fail("Could not load Plaid. Check ad blockers and try again.");
    }
  };

  return (
    <div className="stack">
      <div className="row"><Button onClick={connect} disabled={busy}>{busy ? "Connecting…" : "+ Connect a bank"}</Button></div>
      {error && <div className="error" role="alert">{error}</div>}
    </div>
  );
}
