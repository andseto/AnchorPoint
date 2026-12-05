import "server-only";
import { createClient } from "./supabase/server";

export type Provider = "plaid" | "snaptrade";
export type SavedKey = { provider: Provider; client_id_hint: string };

/** Row level security limits this to the signed-in user. Never selects the secret. Null means the table is unavailable. */
export async function savedKeys(): Promise<SavedKey[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("api_keys").select("provider, client_id_hint");
  return error ? null : (data as SavedKey[]);
}
