-- Marks invented demo history, so it is never shown as real tracking.
alter table public.character_snapshots add column sample boolean not null default false;
