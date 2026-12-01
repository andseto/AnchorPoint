-- AnchorPoint: run this once in Supabase Dashboard > SQL Editor.

-- One row per user holding their whole journal (trades, accounts, goals, ledger, settings).
create table if not exists public.journals (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.journals enable row level security;

drop policy if exists "journals_select_own" on public.journals;
drop policy if exists "journals_insert_own" on public.journals;
drop policy if exists "journals_update_own" on public.journals;
drop policy if exists "journals_delete_own" on public.journals;

create policy "journals_select_own" on public.journals for select to authenticated using (auth.uid() = user_id);
create policy "journals_insert_own" on public.journals for insert to authenticated with check (auth.uid() = user_id);
create policy "journals_update_own" on public.journals for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "journals_delete_own" on public.journals for delete to authenticated using (auth.uid() = user_id);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists journals_touch on public.journals;
create trigger journals_touch before update on public.journals
  for each row execute function public.touch_updated_at();
