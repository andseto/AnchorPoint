import "server-only";

export function env(name: "ALLOWED_EMAIL" | "DATABASE_URL"): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}
