const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (n: number) => usd.format(n);
export const signed = (n: number) => (n > 0 ? "+" : "") + usd.format(n);
export const tone = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "");
export const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
