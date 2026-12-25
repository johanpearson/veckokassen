-- For the household and not for a week, or an allergy that is added this week could be missing next week.
create type public.exclusion_kind as enum ('allergy', 'dislike');

create table public.exclusions (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  kind public.exclusion_kind,
  -- A dislike is a ware in the household's own words, in lower case so that it is not there twice.
  name text check (name = lower(btrim(name)) and name ~ '[[:alpha:]]' and length(name) <= 60),
  primary key (household_id, kind, name),
  -- The same words as allergies in packages/domain, see supabase/tests/allergies.test.ts. The app would not know what another one means.
  constraint only_known_allergies check (kind <> 'allergy' or name = any ('{jordnötter,nötter,mjölk,ägg,gluten,fisk,skaldjur,soja,sesam,selleri,senap,lupin,sulfit}'))
);

alter table public.exclusions enable row level security;
revoke all on public.exclusions from anon, authenticated, service_role;
grant select, insert (kind, name), delete on public.exclusions to authenticated;

create policy "Members see what their household leaves out" on public.exclusions
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members leave something out for their household" on public.exclusions
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members stop leaving something out" on public.exclusions
  for delete to authenticated using (household_id = (select private.my_household_id()));
