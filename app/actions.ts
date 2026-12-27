"use server";

import { requireUser } from "@/lib/auth";
import { DAYS, EDITS_MAX_BYTES, mark, readEdits, readLog, WEEKS, type DayEdits } from "@/lib/gym";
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

/** Saves the user's changes to one day's exercises, replacing that day's earlier changes. */
export async function saveDay(day: number, dayEdits: DayEdits): Promise<{ ok: boolean; full?: boolean }> {
  await requireUser();
  if (!DAYS[day]) return { ok: false };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { ok: false };
  const gymEdits = readEdits({ ...readEdits(data.user.user_metadata?.gymEdits), [DAYS[day].key]: dayEdits });
  if (Buffer.byteLength(JSON.stringify(gymEdits)) > EDITS_MAX_BYTES) return { ok: false, full: true };
  const saved = await supabase.auth.updateUser({ data: { gymEdits } });
  return { ok: !saved.error };
}
