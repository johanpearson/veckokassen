-- BR-5-D: whether one dish on the weekend may cost more than the price choice says. A key that is missing has never been chosen, so it is off for saved choices.
alter domain public.plan_choices drop constraint only_known_choices;
alter domain public.plan_choices add constraint only_known_choices check (
  jsonb_typeof(value) = 'object'
  and value - '{adults,children,dinners,lunchboxes,fisk,vego,kyckling,nöt,fläsk,atLeast,snabb,enkel,långkok,matlåda,kalorisnål,proteinrik,fiberrik,priceLevel,budget,dearerWeekend}'::text[] = '{}'
);
alter domain public.plan_choices add constraint dearer_weekend_on_or_off check (jsonb_typeof(coalesce(value -> 'dearerWeekend', 'false')) = 'boolean');
