import postgres from "postgres";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is empty in .env.local");
  process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL, { prepare: false, ssl: "require", connect_timeout: 10 });
try {
  await sql`select 1`;
  console.log("Database connection OK");
} catch (e) {
  console.error("Database connection failed:", e.code ?? e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
