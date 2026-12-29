-- BR-1-D: the kinds of food where the household is fine with more than the chosen number. A list beside the numbers, so an app from before reads them as exact.
-- A key that is missing has never been chosen, so saved choices are still exact.
alter domain public.plan_choices drop constraint only_known_choices;
alter domain public.plan_choices add constraint only_known_choices check (
  jsonb_typeof(value) = 'object'
  and value - '{adults,children,dinners,lunchboxes,fisk,vego,kyckling,nöt,fläsk,atLeast,snabb,enkel,långkok,matlåda,kalorisnål,proteinrik,fiberrik,priceLevel,budget}'::text[] = '{}'
);
-- The same words as countedTypes in packages/domain.
alter domain public.plan_choices add constraint at_least_known_types check (
  case jsonb_typeof(coalesce(value -> 'atLeast', '[]'))
    when 'array' then value -> 'atLeast' <@ '["fisk", "vego", "kyckling", "nöt", "fläsk"]' and jsonb_array_length(value -> 'atLeast') <= 5
    else false
  end
);
