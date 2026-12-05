import "server-only";

export function env(name: "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY" | "ALLOWED_EMAIL" | "DATABASE_URL"): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}
