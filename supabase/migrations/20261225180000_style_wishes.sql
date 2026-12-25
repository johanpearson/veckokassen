-- The styles that the household would like this week. One key for each, so that two people can change different ones at the same time.
-- The same words as wishedStyles in packages/domain.
alter table public.week_plans
  drop constraint only_known_choices,
  add constraint only_known_choices check (
    jsonb_typeof(preferences) = 'object' and preferences - '{adults,children,dinners,fisk,vego,kyckling,nöt,fläsk,snabb,enkel,långkok,matlåda}'::text[] = '{}'
  ),
  add constraint styles_are_chosen_or_not check (
    array[
      coalesce(preferences -> 'snabb', 'false'),
      coalesce(preferences -> 'enkel', 'false'),
      coalesce(preferences -> 'långkok', 'false'),
      coalesce(preferences -> 'matlåda', 'false')
    ] <@ '{true,false}'::jsonb[]
  );
