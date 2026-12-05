# Personal Dashboard: rules for Claude

## What this is
A public, multi-account, read-only finance and hobbies dashboard (changed by the owner from single-user; this overrides the master doc).
Every user's data must be isolated. Never use the owner's Plaid or SnapTrade keys for other accounts.
Next.js (App Router, TypeScript), Postgres, deployed on Vercel, installable as a PWA.
Data: Plaid (banks, cards) and SnapTrade Personal (Fidelity).

## Design
- Use the existing white glass theme. All colours, blur, borders, radii come from the shared theme tokens.
- Build pages only from the shared components (GlassCard, StatTile, PageHeader, NavBar, Button, Input).
- Phone-first layouts; check 390 px wide and desktop.

## Security (never break these)
- Secrets only in server env vars. Never NEXT_PUBLIC_ for secrets. Never log tokens.
- Every page and API route checks the session server-side.
- Encrypt Plaid and SnapTrade tokens at rest.
- Read-only: never call trading, transfer or money-movement endpoints.
- Money as integer cents or numeric, never float.

## Plaid
- Sandbox until told otherwise. Trial plan has a hard cap of 10 Items that never frees up.
- Check for an existing connection to an institution before opening Plaid Link.
- Use /transactions/sync with a stored cursor.

## How to work
- Work phase by phase from the master doc. Finish and verify one phase before starting the next.
- Small commits with clear messages on the dashboard branch.
- Ask before adding a new dependency or changing the database schema.
- After each phase: run the build, fix type errors, and list what to test by hand.

## User API keys
- Each user supplies their own Plaid and SnapTrade keys at /setup. They are sealed with `lib/crypto.ts` and stored in `public.api_keys` (`supabase/api-keys.sql`) under own-row, aal2 policies.
- Never send a saved secret back to the browser or log it.

## Existing site (Phase 0 audit)
- Static HTML with no build step: `AnchorPoint Auth.dc.html`, `AnchorPoint Journal.dc.html`, `index.html` (redirect).
- `support.js` is a generated runtime that loads React from unpkg and evaluates page logic with `new Function`. It is incompatible with a strict CSP; do not carry it into Next.js.
- Theme tokens are the `--ap-*` CSS variables in the `<helmet><style>` block of each page (light "dawn" and dark "dusk"). Component styles are inline `style` attributes.
- Fonts: Plus Jakarta Sans (UI), JetBrains Mono (numbers).
- Below 900 px, backdrop blur and background orbs are turned off for performance. Keep that.
- `_ds/` (an unrelated "Modernist" design system) and `Delta Journal.dc.html` (older journal) are not part of the theme.
- Supabase is already in use (auth, and a `public.journals` table holding each user's journal as JSON, protected by RLS). Journal data must not be lost in the migration.
- The Supabase publishable key is public. Any new table in the `public` schema needs RLS enabled (no anon or authenticated policies for server-only tables) or must live in a non-exposed schema.
- The old site stays on `main` until the owner says otherwise.

## The Next.js app (Phase 1)
- `npm run dev`, `npm run build`, `npm run typecheck`, `npm run db:check`. Env names are in `.env.example`.
- Auth is Supabase password plus TOTP. The one rule is `lib/access.ts`: any signed-up account, aal2, 7-day maximum session.
- `proxy.ts` guards routes and sets the CSP. Every page, server action and API route must still call `requireUser()` (or check access itself).
- The CSP has a per-request nonce: no inline `style` attributes, no third-party scripts. Plaid Link (Phase 2) will need explicit CSP entries.
- Styles live in `app/theme.css` (tokens) and `app/globals.css`.
- The old HTML files stay in the repo root; Next.js does not serve them.
