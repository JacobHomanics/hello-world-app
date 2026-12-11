create table public.my_characters (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  characters jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now()
);

alter table public.my_characters enable row level security;

create policy "Users read their own characters" on public.my_characters
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own characters" on public.my_characters
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update their own characters" on public.my_characters
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Blizzard player data must be refreshed or removed within 30 days.
create extension if not exists pg_cron;
select cron.schedule(
  'expire-blizzard-data',
  '17 9 * * *',
  $$delete from public.my_characters where fetched_at < now() - interval '29 days'$$
);
