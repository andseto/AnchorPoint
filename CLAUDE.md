# AnchorPoint

A private gym organizer: a wall of 260 checkboxes, one per gym day of 2027 (Monday to Friday), with attendance stats and the workout plan. Next.js (App Router, TypeScript), Supabase, Vercel. It replaced a finance dashboard, which is in Git history up to commit 0fc640f.

## Commands
`npm run dev`, `npm run build`, `npm run typecheck`. No environment variables are required.

## Design
A lifting platform: plain wall, wood floor, one bumper plate colour per day. Barlow. Light and dark. Styles are all in `app/globals.css`.

## Rules
- Auth is a Supabase password (`lib/access.ts`), remembered for 7 days. The owner turned two-step verification off on 2026-12-27. Every page and server action calls `requireUser()`.
- The plan and all date logic live in `lib/gym.ts`.
- Checks are a 52-character string in the user's Supabase metadata (`gym2027`), written only by `app/actions.ts`. The user's own exercise, set and rep changes are in `gymEdits`, by day and exercise position, holding only changed fields; reordering `DAYS` moves them onto other exercises. Metadata travels in the session cookie, so keep it small (`EDITS_MAX_BYTES`).
- The finance and journal tables still exist in Supabase with their rows. This app does not use them; do not drop them without asking. Their row rules (all but `journals`) still require an `aal2` session, which keeps them locked to password-only logins; do not relax that.
- Phone first; check 390 px and desktop. Ask before adding dependencies.
