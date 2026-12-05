-- Adds a photo to goals.
alter table public.goals add column if not exists image text not null default '';
