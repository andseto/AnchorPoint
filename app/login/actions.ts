"use server";

import { redirect } from "next/navigation";
import { allowAttempt } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; notice?: string };

const TOO_MANY = "Too many attempts. Wait 15 minutes and try again.";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allowAttempt("password"))) return { error: TOO_MANY };
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const failed = { error: "Incorrect email or password." };
  if (!email || !password) return failed;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return failed;
  redirect("/");
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allowAttempt("signup"))) return { error: TOO_MANY };
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || password.length < 12) return { error: "Enter an email and a password of at least 12 characters." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { error: "Could not create the account. Try a stronger password, or try again later." };
  if (data.session) redirect("/");
  // Same message whether or not the address is already registered.
  return { notice: "Check your email for a confirmation link, then log in." };
}

export async function signOut() {
  const supabase = await createClient();
  // "local" ends this session only, so other devices stay signed in.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
