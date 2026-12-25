-- How many lunch boxes the household would like this week. Saved with the other choices, so the next week starts with the same number.
alter table public.week_plans
  drop constraint only_known_choices,
  add constraint only_known_choices check (
    jsonb_typeof(preferences) = 'object' and preferences - '{adults,children,dinners,lunchboxes,fisk,vego,kyckling,nöt,fläsk,snabb,enkel,långkok,matlåda}'::text[] = '{}'
  ),
  add constraint lunchboxes_from_0_to_12 check (coalesce(preferences -> 'lunchboxes', '0') = any ('{0,1,2,3,4,5,6,7,8,9,10,11,12}'::jsonb[]));

-- How many of them that somebody has chosen to take from the recipe. null: the app decides, see lunchboxesIn in packages/domain.
alter table public.week_recipes add column lunchboxes smallint check (lunchboxes between 0 and 12);
grant update (lunchboxes) on public.week_recipes to authenticated;
create policy "Members choose lunch boxes in their household's weeks" on public.week_recipes
  for update to authenticated using (household_id = (select private.my_household_id()));
