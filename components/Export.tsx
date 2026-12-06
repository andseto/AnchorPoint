"use client";

import type { Txn } from "@/lib/finance";
import { Button } from "./Button";

// Cells starting with these would run as formulas in a spreadsheet.
const safe = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;

export function Export({ txns, month }: { txns: Txn[]; month: string }) {
  const download = () => {
    const lines = ["Date,Name,Category,Amount", ...txns.map((t) => [t.date, safe(t.name), safe(t.category), (-t.cents / 100).toFixed(2)].join(","))];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `spending-${month}.csv` }).click();
    URL.revokeObjectURL(url);
  };
  return <Button type="button" variant="quiet" onClick={download} disabled={!txns.length}>Export CSV</Button>;
}
