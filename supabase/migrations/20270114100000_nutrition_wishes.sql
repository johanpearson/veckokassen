-- The household can wish for food with few calories, much protein or much fiber. The same choices as before, and three more.
-- The same words as wishedStyles in packages/domain. A key that is missing has never been chosen, so saved choices stay as they are.
alter domain public.plan_choices drop constraint only_known_choices;
alter domain public.plan_choices add constraint only_known_choices check (
  jsonb_typeof(value) = 'object'
  and value - '{adults,children,dinners,lunchboxes,fisk,vego,kyckling,nöt,fläsk,snabb,enkel,långkok,matlåda,kalorisnål,proteinrik,fiberrik,priceLevel,budget}'::text[] = '{}'
);
alter domain public.plan_choices drop constraint styles_are_chosen_or_not;
alter domain public.plan_choices add constraint styles_are_chosen_or_not check (
  array[
    coalesce(value -> 'snabb', 'false'),
    coalesce(value -> 'enkel', 'false'),
    coalesce(value -> 'långkok', 'false'),
    coalesce(value -> 'matlåda', 'false'),
    coalesce(value -> 'kalorisnål', 'false'),
    coalesce(value -> 'proteinrik', 'false'),
    coalesce(value -> 'fiberrik', 'false')
  ] <@ '{true,false}'::jsonb[]
);
