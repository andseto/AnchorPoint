# AnchorPoint

Public, multi-account, read-only finance dashboard (net worth, spending calendar, goals). Next.js (App Router, TypeScript), Supabase, Vercel.

## Commands
`npm run dev`, `npm run build`, `npm run typecheck`. Database: run `supabase/setup.sql` then `supabase/dashboard.sql`. Env: `TOKEN_ENCRYPTION_KEY`.

## Design
Liquid glass over a coloured scene (`components/Scene.tsx`), white text, Urbanist. Styles are all in `app/globals.css`.

## Rules
- Auth is Supabase password plus TOTP (`lib/access.ts`). Every page and server action calls `requireUser()`.
- Row level security isolates users: own rows only, aal2. New tables need the same.
- Users bring their own Plaid and SnapTrade keys. Secrets and access tokens are sealed with `lib/crypto.ts`, never sent to the browser or logged.
- Read-only: never call trading or money-movement endpoints.
- Money is integer cents (`lib/format.ts`). Net worth history is one row per day, never written from a partial load.
- The trading journal was removed from the app; its `journals` table and rows are kept.
- Phone first; check 390 px and desktop. Ask before adding dependencies.
