"use server";

import { requireUser } from "@/lib/auth";
import { apply, COLLECTIONS, type Op } from "@/lib/journal";
import { createClient } from "@/lib/supabase/server";

/** Reads the stored journal, applies one change and writes it back. Never writes if the read failed. */
export async function changeJournal(op: Op): Promise<{ error?: string }> {
  await requireUser();
  if ((op.type === "upsert" || op.type === "remove") && !COLLECTIONS.includes(op.collection)) return { error: "Unknown change." };
  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return { error: "Your session ended. Log in again." };
  const { data: row, error } = await supabase.from("journals").select("data").eq("user_id", user.user.id).maybeSingle();
  if (error) return { error: "Could not read your journal. Nothing was changed." };
  const saved = await supabase.from("journals").upsert({ user_id: user.user.id, data: apply(row?.data ?? {}, op) });
  return saved.error ? { error: "Could not save. Try again." } : {};
}
