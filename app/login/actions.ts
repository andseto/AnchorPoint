"use server";

import { redirect } from "next/navigation";
import { accessFor } from "@/lib/access";
import { savedKeys } from "@/lib/keys";
import { allowAttempt } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; notice?: string };
export type EnrollState = FormState & { factorId?: string; qr?: string; secret?: string };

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
  redirect("/login/mfa");
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!(await allowAttempt("signup"))) return { error: TOO_MANY };
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || password.length < 12) return { error: "Enter an email and a password of at least 12 characters." };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { error: "Could not create the account. Try a stronger password, or try again later." };
  if (data.session) redirect("/login/mfa");
  // Same message whether or not the address is already registered.
  return { notice: "Check your email for a confirmation link, then log in." };
}

/** Server actions are public endpoints, so the second-factor actions check the first factor themselves. */
async function passwordSession() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (accessFor(data?.claims) === "denied") redirect("/login");
  return supabase;
}

export async function startEnroll(): Promise<EnrollState> {
  const supabase = await passwordSession();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { error: "Could not reach the sign-in service." };
  // A verified factor means setup is already done; never add another from a password-only session.
  if (factors.totp.length > 0) redirect("/login/mfa");
  // Clear half-finished setups.
  for (const f of factors.all.filter((f) => f.status === "unverified")) await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Dashboard ${Date.now()}` });
  if (error) return { error: "Could not start setup. Check that TOTP is enabled in Supabase." };
  const svg = data.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, "");
  return { factorId: data.id, secret: data.totp.secret, qr: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` };
}

export async function verifyCode(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await passwordSession();
  if (!(await allowAttempt("code"))) return { error: TOO_MANY };
  const factorId = String(form.get("factorId") ?? "");
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code." };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: "That code did not work. Try the current one." };
  const keys = await savedKeys();
  redirect(keys?.length === 0 ? "/setup" : "/"); // new accounts go to key setup
}

export async function signOut() {
  const supabase = await createClient();
  // "local" ends this session only, so other devices and the old journal stay signed in.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
