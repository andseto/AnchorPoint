import "server-only";
import { headers } from "next/headers";

// In memory, so each server instance counts separately. It slows guessing on top of Supabase's own limits.
const hits = new Map<string, number[]>();

export async function allowAttempt(bucket: string, limit = 5, windowMs = 15 * 60 * 1000): Promise<boolean> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) return false;
  hits.set(key, [...recent, now]);
  return true;
}
