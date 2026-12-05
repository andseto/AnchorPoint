const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
/** All amounts in the app are whole cents. */
export const money = (cents: number) => usd.format(cents / 100);
export const signed = (cents: number) => (cents > 0 ? "+" : "") + money(cents);
export const tone = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "");
export const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
export const monthName = (month: string) => new Date(`${month}-15T12:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });

/** Parses typed dollars into cents without floating point. Null if it is not an amount. */
export function toCents(input: unknown): number | null {
  const m = String(input ?? "").replace(/[$,\s]/g, "").match(/^(-?)(\d{1,12})(?:\.(\d{0,2}))?$/);
  return m ? (m[1] ? -1 : 1) * (Number(m[2]) * 100 + Number((m[3] ?? "").padEnd(2, "0"))) : null;
}
