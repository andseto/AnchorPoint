# AnchorPoint

Public, multi-account, read-only finance dashboard plus trading journal. Next.js (App Router, TypeScript), Supabase, Vercel.

## Commands
`npm run dev`, `npm run build`, `npm run typecheck`. Database: run `supabase/setup.sql`. Env: `TOKEN_ENCRYPTION_KEY`.

## Rules
- Auth is Supabase password plus TOTP (`lib/access.ts`). Every page and server action calls `requireUser()`.
- Row level security isolates users: own rows only, aal2. New tables need the same.
- Users bring their own Plaid and SnapTrade keys. Secrets and access tokens are sealed with `lib/crypto.ts`, never sent to the browser or logged.
- Read-only: never call trading or money-movement endpoints.
- Journal data is one JSON row per user. Change it only through `apply()` in `lib/journal.ts` so unknown fields survive.
- Phone first; check 390 px and desktop. Ask before adding dependencies.
