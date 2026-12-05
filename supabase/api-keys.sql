-- Run once in Supabase Dashboard > SQL Editor.
-- Each user's Plaid / SnapTrade keys. secret_box is encrypted by the app (AES-256-GCM)
-- with TOKEN_ENCRYPTION_KEY, which is never stored in the database.

create table if not exists public.api_keys (
  user_id        uuid not null references auth.users (id) on delete cascade,
  provider       text not null check (provider in ('plaid', 'snaptrade')),
  client_id_hint text not null,
  secret_box     text not null,
  verified_at    timestamptz not null default now(),
  primary key (user_id, provider)
);

alter table public.api_keys enable row level security;
revoke all on public.api_keys from anon;
grant select, insert, update, delete on public.api_keys to authenticated;

-- Own rows only, and only after both sign-in factors.
drop policy if exists "api_keys_own" on public.api_keys;
create policy "api_keys_own" on public.api_keys for all to authenticated
  using (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2')
  with check (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2');
