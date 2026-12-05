import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";

function connect() {
  // prepare: false is required by Supabase's transaction pooler.
  return drizzle(postgres(env("DATABASE_URL"), { prepare: false, ssl: "require" }));
}

let db: ReturnType<typeof connect> | undefined;
export const getDb = () => (db ??= connect());
