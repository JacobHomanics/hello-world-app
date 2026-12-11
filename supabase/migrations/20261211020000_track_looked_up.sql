-- Any character that gets looked up is tracked, without sign-in.
create table public.tracked_characters (
  name text not null,
  surname text not null,
  last_looked_up_at timestamptz not null default now(),
  primary key (name, surname)
);
-- No policies: written through track_character(), read by the snapshot function.
alter table public.tracked_characters enable row level security;

create function public.track_character(p_name text, p_surname text)
returns void language sql security definer set search_path = '' as $$
  insert into public.tracked_characters (name, surname)
  select initcap(p_name), initcap(p_surname)
  where p_name ~ '^[[:alpha:]]{2,24}$' and p_surname ~ '^[[:alpha:]]{2,24}$'
  on conflict (name, surname) do update set last_looked_up_at = now();
$$;
revoke execute on function public.track_character(text, text) from public;
grant execute on function public.track_character(text, text) to anon, authenticated;

-- History is public, like the character data itself.
drop policy "Users read history for their own characters" on public.character_snapshots;
create policy "Anyone can read history" on public.character_snapshots
  for select to anon, authenticated using (true);

select cron.schedule('expire-tracked-characters', '31 9 * * *', $$
  delete from public.tracked_characters where last_looked_up_at < now() - interval '29 days';
$$);
