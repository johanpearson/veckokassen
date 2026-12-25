-- How many dinners of each kind of food, 0 to 3. null: any number. One key for each, so that two people can change different ones at the same time.
-- The same words as countedTypes in packages/domain.
alter table public.week_plans
  drop constraint only_known_choices,
  add constraint only_known_choices check (jsonb_typeof(preferences) = 'object' and preferences - '{adults,children,dinners,fisk,vego,kyckling,nöt,fläsk}'::text[] = '{}'),
  add constraint frequencies_from_0_to_3 check (
    array[
      coalesce(preferences -> 'fisk', 'null'),
      coalesce(preferences -> 'vego', 'null'),
      coalesce(preferences -> 'kyckling', 'null'),
      coalesce(preferences -> 'nöt', 'null'),
      coalesce(preferences -> 'fläsk', 'null')
    ] <@ '{0,1,2,3,"null"}'::jsonb[]
  );
