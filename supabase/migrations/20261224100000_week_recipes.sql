-- One row per recipe instead of a list per week, so that two people can choose at the same time and a removed recipe leaves the week.
create table public.week_recipes (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  -- ISO 8601. The first days of January can belong to the year before.
  week text check (week ~ '^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$'),
  recipe_id uuid references public.recipes on delete cascade,
  added_at timestamptz not null default now(),
  primary key (household_id, week, recipe_id)
);
create index on public.week_recipes (recipe_id);

alter table public.week_recipes enable row level security;
revoke all on public.week_recipes from anon, authenticated, service_role;
grant select, insert (household_id, week, recipe_id), delete on public.week_recipes to authenticated;

create policy "Members see their household's weeks" on public.week_recipes
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members add recipes they see to their household's weeks" on public.week_recipes
  for insert to authenticated
  with check (household_id = (select private.my_household_id()) and recipe_id in (select id from public.recipes));
create policy "Members remove recipes from their household's weeks" on public.week_recipes
  for delete to authenticated using (household_id = (select private.my_household_id()));
