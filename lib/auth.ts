import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { accessFor, type Access } from "./access";
import { createClient } from "./supabase/server";

export const getAccess = cache(async (): Promise<Access> => {
  const supabase = await createClient();
  // getUser asks Supabase, so a revoked session or deleted user is rejected immediately.
  const { data: user, error } = await supabase.auth.getUser();
  if (error || !user.user) return "denied";
  const { data } = await supabase.auth.getClaims();
  return accessFor(data?.claims);
});

/** Call at the top of every protected page, server action and API route. */
export async function requireUser(): Promise<void> {
  const access = await getAccess();
  if (access === "denied") redirect("/login");
  if (access === "needs-mfa") redirect("/login/mfa");
}
