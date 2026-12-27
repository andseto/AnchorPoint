"use server";

import { requireUser } from "@/lib/auth";
import { mark, readLog, WEEKS } from "@/lib/gym";
import { createClient } from "@/lib/supabase/server";

/** Saves one check on the signed-in user's own account record, so it shows on every device. */
export async function setDay(week: number, day: number, on: boolean): Promise<{ ok: boolean }> {
  await requireUser();
  if (!Number.isInteger(week) || week < 0 || week >= WEEKS || !Number.isInteger(day) || day < 0 || day > 4 || typeof on !== "boolean") return { ok: false };
  const supabase = await createClient();
  // Read the latest log first, so a check made on another device is kept.
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { ok: false };
  const gym2027 = mark(readLog(data.user.user_metadata?.gym2027), week, day, on);
  const saved = await supabase.auth.updateUser({ data: { gym2027 } });
  return { ok: !saved.error };
}
