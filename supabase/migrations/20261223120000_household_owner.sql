-- Set by supabase/scripts/create-household.sql. Members can read it, but have no right to change it.
alter table public.members
  add column is_owner boolean not null default false,
  add constraint owners_have_an_account check (user_id is not null or not is_owner);
create unique index one_owner_per_household on public.members (household_id) where is_owner;
