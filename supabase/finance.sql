-- Budgets, recurring bills and hand-entered holdings. Run once after dashboard.sql. Money is whole cents.
create table if not exists public.budgets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category    text not null,
  limit_cents bigint not null check (limit_cents > 0),
  unique (user_id, category)
);
create table if not exists public.bills (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name     text not null,
  cents    bigint not null check (cents > 0),
  day      int not null check (day between 1 and 31)
);
create table if not exists public.holdings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  symbol      text not null,
  name        text not null default '',
  units       numeric(20, 6) not null check (units > 0),
  price_cents bigint not null check (price_cents >= 0),
  cost_cents  bigint not null default 0 check (cost_cents >= 0)  -- average cost per unit
);

do $$
declare t text;
begin
  foreach t in array array['budgets', 'bills', 'holdings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format($p$create policy own_rows on public.%I for all to authenticated
      using (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2')
      with check (auth.uid() = user_id and (auth.jwt() ->> 'aal') = 'aal2')$p$, t);
  end loop;
end $$;
