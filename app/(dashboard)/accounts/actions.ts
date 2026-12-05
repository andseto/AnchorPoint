"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { open, seal } from "@/lib/crypto";
import { plaid, plaidKeys } from "@/lib/finance";
import { allowAttempt } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export async function startLink(): Promise<{ token?: string; error?: string }> {
  await requireUser();
  if (!(await allowAttempt("link", 20))) return { error: "Too many attempts. Wait 15 minutes." };
  try {
    const found = await plaidKeys();
    if (!found) return { error: "Add your Plaid keys in Setup first." };
    const res = await plaid<{ link_token: string }>(found.keys, "/link/token/create", { user: { client_user_id: found.userId }, client_name: "AnchorPoint", products: ["transactions"], transactions: { days_requested: 730 }, country_codes: ["US"], language: "en" });
    return { token: res.link_token };
  } catch (e) {
    return { error: `Plaid could not start (${(e as Error).message}).` };
  }
}

export async function finishLink(publicToken: string, institutionId: string, institutionName: string): Promise<{ error?: string }> {
  await requireUser();
  try {
    const found = await plaidKeys();
    if (!found) return { error: "Add your Plaid keys in Setup first." };
    const supabase = await createClient();
    const existing = await supabase.from("plaid_items").select("item_id").eq("institution_id", institutionId);
    if (existing.error) return { error: "Bank storage is not set up. Run supabase/setup.sql." };
    if (existing.data.length) return { error: `${institutionName} is already connected.` };
    const res = await plaid<{ access_token: string; item_id: string }>(found.keys, "/item/public_token/exchange", { public_token: publicToken });
    const { error } = await supabase.from("plaid_items").insert({ user_id: found.userId, item_id: res.item_id, institution_id: institutionId, institution_name: institutionName.slice(0, 100), token_box: seal(res.access_token, `${found.userId}:item:${res.item_id}`) });
    if (error) return { error: "The bank connected but could not be saved." };
    revalidatePath("/", "layout");
    return {};
  } catch (e) {
    return { error: `Could not connect the bank (${(e as Error).message}).` };
  }
}

export async function removeBank(form: FormData) {
  await requireUser();
  const itemId = String(form.get("itemId") ?? "");
  const supabase = await createClient();
  const { data } = await supabase.from("plaid_items").select("token_box").eq("item_id", itemId).maybeSingle();
  if (!data) return;
  try {
    const found = await plaidKeys();
    if (found) await plaid(found.keys, "/item/remove", { access_token: open(data.token_box, `${found.userId}:item:${itemId}`) });
  } catch {
    // The local copy is removed even if Plaid is unreachable or the token is already dead.
  }
  await supabase.from("plaid_items").delete().eq("item_id", itemId);
  revalidatePath("/", "layout");
}
