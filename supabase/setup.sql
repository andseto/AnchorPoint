-- Run all of this once in Supabase > SQL Editor. Safe to run again; it never deletes data.

-- Journals (you already have this table; its rows and access rules stay as they were).
create table if not exists public.journals (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.journals enable row level security;
drop policy if exists "journals_select_own" on public.journals;
create policy "journals_select_own" on public.journals for select to authenticated using (auth.uid() = user_id);
drop policy if exists "journals_insert_own" on public.journals;
create policy "journals_insert_own" on public.journals for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "journals_update_own" on public.journals;
create policy "journals_update_own" on public.journals for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "journals_delete_own" on public.journals;
create policy "journals_delete_own" on public.journals for delete to authenticated using (auth.uid() = user_id);

-- Each user's Plaid / SnapTrade keys, encrypted by the app.
create table if not exists public.api_keys (
  user_id        uuid not null references auth.users (id) on delete cascade,
  provider       text not null check (provider in ('plaid', 'snaptrade')),
  client_id_hint text not null,
  secret_box     text not null,
  verified_at    timestamptz not null default now(),
  primary key (user_id, provider)
);

-- One row per linked bank. The access token is encrypted by the app.
create table if not exists public.plaid_items (
  user_id          uuid not null references auth.users (id) on delete cascade,
  item_id          text not null,
  institution_id   text not null,
  institution_name text not null,
  token_box        text not null,
  created_at       timestamptz not null default now(),
  primary key (user_id, item_id),
  unique (user_id, institution_id)
);

alter table public.api_keys enable row level security;
alter table public.plaid_items enable row level security;
revoke all on public.journals, public.api_keys, public.plaid_items from anon;
grant select, insert, update, delete on public.journals, public.api_keys, public.plaid_items to authenticated;

drop policy if exists "api_keys_own" on public.api_keys;
create policy "api_keys_own" on public.api_keys for all to authenticated
  using (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2')
  with check (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "plaid_items_own" on public.plaid_items;
create policy "plaid_items_own" on public.plaid_items for all to authenticated
  using (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2')
  with check (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2');

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists journals_touch on public.journals;
create trigger journals_touch before update on public.journals
  for each row execute function public.touch_updated_at();
