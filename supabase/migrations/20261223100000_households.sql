create type public.age_group as enum ('child_1_3', 'child_4_9', 'child_10_17', 'adult');

create table public.households (
  id uuid primary key default gen_random_uuid(),
  defaults jsonb not null default '{}' check (jsonb_typeof(defaults) = 'object')
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  -- Unique: an account belongs to at most one household.
  user_id uuid unique references auth.users on delete cascade,
  age_group public.age_group not null,
  -- The upper limit also stops NaN and infinity, which count as more than 0.
  portion_factor numeric not null check (portion_factor > 0 and portion_factor < 10),
  constraint children_have_no_account check (user_id is null or age_group = 'adult')
);
create index on public.members (household_id);

-- Not in public, so it can't be called through the API.
create schema private;
grant usage on schema private to authenticated;

-- Security definer, because a rule on members that reads members would call itself forever.
create function private.my_household_id() returns uuid
language sql stable security definer set search_path = ''
as 'select household_id from public.members where user_id = auth.uid()';
revoke execute on function private.my_household_id() from public;
grant execute on function private.my_household_id() to authenticated;

alter table public.households enable row level security;
alter table public.members enable row level security;

-- Older Supabase projects grant everything on new tables, newer ones nothing. Start from nothing in both.
revoke all on public.households, public.members from anon, authenticated, service_role;
-- Only columns that are safe to change. Nobody can set user_id or household_id on an existing member.
grant select, update (defaults) on public.households to authenticated;
grant select, delete, insert (household_id, age_group, portion_factor), update (age_group, portion_factor)
  on public.members to authenticated;

create policy "Members see their household" on public.households
  for select to authenticated using (id = (select private.my_household_id()));
create policy "Members change their household" on public.households
  for update to authenticated using (id = (select private.my_household_id()));

create policy "Members see their household's members" on public.members
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members add people without an account" on public.members
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change their household's members" on public.members
  for update to authenticated using (household_id = (select private.my_household_id()));
create policy "Members remove people without an account" on public.members
  for delete to authenticated using (household_id = (select private.my_household_id()) and user_id is null);
