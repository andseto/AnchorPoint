-- Run once in Supabase > SQL Editor, after setup.sql. Creates new tables only. Money is stored in whole cents.

create table if not exists public.goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title         text not null,
  target_cents  bigint not null check (target_cents > 0),
  source        text not null check (source in ('networth', 'cash', 'investments', 'manual')),
  current_cents bigint not null default 0,
  target_date   date,
  created_at    timestamptz not null default now()
);

create table if not exists public.manual_accounts (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name    text not null,
  kind    text not null check (kind in ('cash', 'investment', 'asset', 'debt')),
  cents   bigint not null
);

create table if not exists public.entries (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date     date not null,
  name     text not null,
  category text not null,
  cents    bigint not null  -- positive = money spent, negative = money received
);

create table if not exists public.net_worth_daily (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null,
  cash        bigint not null,
  investments bigint not null,
  assets      bigint not null,
  debt        bigint not null,
  primary key (user_id, date)
);

do $$
declare t text;
begin
  foreach t in array array['goals', 'manual_accounts', 'entries', 'net_worth_daily'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format($p$create policy own_rows on public.%I for all to authenticated
      using (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2')
      with check (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2')$p$, t);
  end loop;
end $$;
