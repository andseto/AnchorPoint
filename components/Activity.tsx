import type { Txn } from "@/lib/finance";
import { shortDate, signed } from "@/lib/format";

const KINDS: [RegExp, string, string][] = [
  [/food|drink|dining|grocer/i, "food", "M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"],
  [/transport|gas|auto/i, "car", "M5 16V9l2-4h10l2 4v7zM5 11h14M7 16v3M17 16v3"],
  [/rent|utilit|home/i, "home", "M3 11l9-8 9 8M5 10v10h14V10"],
  [/income|payroll/i, "pay", "M12 19V5M6 11l6-6 6 6"],
  [/entertain|travel/i, "fun", "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"],
  [/./, "shop", "M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"],
];

export function Icon({ category }: { category: string }) {
  const [, kind, d] = KINDS.find(([re]) => re.test(category))!;
  return <span className={`icon-tile ${kind}`} aria-hidden><svg viewBox="0 0 24 24"><path d={d} /></svg></span>;
}

export function Activity({ txns }: { txns: Txn[] }) {
  return (
    <ul className="list">
      {txns.map((t) => (
        <li key={t.id}>
          <div className="line hoverable">
            <Icon category={t.category} />
            <span className="grow"><b>{t.name}</b><small>{shortDate(t.date)} · <span className="cap">{t.category}</span></small></span>
            <span className={`delta ${t.cents < 0 ? "up" : ""}`}>{signed(-t.cents)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
