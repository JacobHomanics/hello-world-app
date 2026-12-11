create table public.character_snapshots (
  id bigint generated always as identity primary key,
  name text not null,
  surname text not null,
  level int not null,
  gear jsonb not null,
  taken_at timestamptz not null default now(),
  checked_at timestamptz not null default now()
);
create index character_snapshots_lookup on public.character_snapshots (name, surname, taken_at desc);

alter table public.character_snapshots enable row level security;
create policy "Users read history for their own characters" on public.character_snapshots
  for select to authenticated using (
    exists (
      select 1 from public.my_characters m
      where m.user_id = (select auth.uid())
        and m.characters @> jsonb_build_array(
          jsonb_build_object('name', character_snapshots.name, 'surname', character_snapshots.surname))
    )
  );

-- One row, so the function runs at most once per interval no matter who calls it.
create table public.snapshot_runs (
  id boolean primary key default true check (id),
  ran_at timestamptz not null default 'epoch'
);
alter table public.snapshot_runs enable row level security;
insert into public.snapshot_runs default values;

create extension if not exists pg_net;

-- The key below is the public anon key, the same one the browser receives.
select cron.schedule('snapshot-gear', '* * * * *', $$
  select net.http_post(
    url := 'https://mpyqzusqjnrxryhgcdfx.supabase.co/functions/v1/snapshot-gear',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization',
      'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1weXF6dXNxam5yeHJ5aGdjZGZ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NDYyNzYsImV4cCI6MjExMjUyMjI3Nn0.QRltymJByyX-bwNIZbRhObyJU2dBgpQ3OecD70GOYmo'),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  )
$$);

-- Remove data not re-fetched within 30 days, and trim the job log.
select cron.schedule('expire-gear-history', '23 9 * * *', $$
  delete from public.character_snapshots where checked_at < now() - interval '29 days';
  delete from cron.job_run_details where end_time < now() - interval '1 day';
$$);
