"use server";

import { requireUser } from "@/lib/auth";
import { DAYS, EDITS_MAX_BYTES, editPlan, mark, readEdits, readLog, WEEKS, type Edits, type Field } from "@/lib/gym";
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

type EditResult = { ok: boolean; full?: boolean };

async function changeEdits(change: (edits: Edits) => Edits): Promise<EditResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { ok: false };
  const gymEdits = change(readEdits(data.user.user_metadata?.gymEdits));
  if (Buffer.byteLength(JSON.stringify(gymEdits)) > EDITS_MAX_BYTES) return { ok: false, full: true };
  const saved = await supabase.auth.updateUser({ data: { gymEdits } });
  return { ok: !saved.error };
}

/** Changes one exercise's name, sets or reps for every week. Empty text puts the original back. */
export async function saveExercise(day: number, index: number, field: Field, text: string): Promise<EditResult> {
  await requireUser();
  if (!DAYS[day]?.exercises[index] || !["name", "sets", "reps"].includes(field) || typeof text !== "string") return { ok: false };
  return changeEdits((edits) => editPlan(edits, DAYS[day].key, index, field, text));
}

export async function resetExercises(day: number): Promise<EditResult> {
  await requireUser();
  if (!DAYS[day]) return { ok: false };
  return changeEdits((edits) => readEdits({ ...edits, [DAYS[day].key]: {} }));
}
