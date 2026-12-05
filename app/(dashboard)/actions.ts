"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { today, toCents } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim().slice(0, 120);
const date = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const pick = <T extends string>(v: string, allowed: readonly T[]) => (allowed.includes(v as T) ? (v as T) : allowed[0]);
const TABLES = ["goals", "manual_accounts", "entries"] as const;

async function write(table: (typeof TABLES)[number], id: string, row: object) {
  const supabase = await createClient();
  const { error } = id ? await supabase.from(table).update(row).eq("id", id) : await supabase.from(table).insert(row);
  if (error) throw new Error("Could not save. Has supabase/dashboard.sql been run?");
  revalidatePath("/", "layout");
}

export async function saveGoal(f: FormData) {
  await requireUser();
  const target = toCents(f.get("target"));
  if (!text(f, "title") || !target || target <= 0) return;
  // The photo is only written when it was changed, and only as a small JPEG made by the browser.
  const image = String(f.get("image") ?? "");
  if (image && !(image.startsWith("data:image/jpeg;base64,") && image.length < 2_000_000)) throw new Error("Unsupported image");
  const photo = f.get("imageChanged") === "1" ? { image } : {};
  await write("goals", text(f, "id"), { ...photo, title: text(f, "title"), target_cents: target, source: pick(text(f, "source"), ["networth", "cash", "investments", "manual"]), current_cents: toCents(f.get("current")) ?? 0, target_date: date(text(f, "date")) });
}

export async function saveManual(f: FormData) {
  await requireUser();
  const cents = toCents(f.get("amount"));
  if (!text(f, "name") || cents === null) return;
  await write("manual_accounts", text(f, "id"), { name: text(f, "name"), kind: pick(text(f, "kind"), ["cash", "investment", "asset", "debt"]), cents: Math.abs(cents) });
}

export async function saveEntry(f: FormData) {
  await requireUser();
  const cents = toCents(f.get("amount"));
  if (!text(f, "name") || !cents) return;
  const spent = text(f, "direction") !== "in";
  await write("entries", "", { date: date(text(f, "date")) ?? today(), name: text(f, "name"), category: text(f, "category").toLowerCase() || "other", cents: spent ? Math.abs(cents) : -Math.abs(cents) });
}

export async function removeRow(f: FormData) {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from(pick(text(f, "table"), TABLES)).delete().eq("id", text(f, "id"));
  if (error) throw new Error("Could not delete.");
  revalidatePath("/", "layout");
}
