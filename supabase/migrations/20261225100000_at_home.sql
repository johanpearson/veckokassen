-- A marked item is either in the basket or already at home, so it is the same row. The rules for the row hold for both.
alter table public.checked_items add column at_home boolean not null default false;
grant insert (at_home), update (at_home) on public.checked_items to authenticated;
