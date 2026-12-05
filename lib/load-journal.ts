import "server-only";
import { normalize, type Journal } from "./journal";
import { createClient } from "./supabase/server";

/** Row level security returns only the signed-in user's row. Null means it could not be read. */
export async function loadJournal(): Promise<Journal | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("journals").select("data").maybeSingle();
  return error ? null : normalize(data?.data);
}
