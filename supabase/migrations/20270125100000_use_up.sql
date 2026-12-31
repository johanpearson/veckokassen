-- SYN-6-A: wares that the household has at home and wants to use up this week. A key that is missing means none. The names are checked in the app, see readWareToUseUp in packages/domain.
alter domain public.plan_choices drop constraint only_known_choices;
alter domain public.plan_choices add constraint only_known_choices check (
  jsonb_typeof(value) = 'object'
  and value - '{adults,children,dinners,lunchboxes,fisk,vego,kyckling,nöt,fläsk,atLeast,snabb,enkel,långkok,matlåda,kalorisnål,proteinrik,fiberrik,priceLevel,budget,dearerWeekend,useUp}'::text[] = '{}'
);
alter domain public.plan_choices add constraint at_most_5_wares_to_use_up check (
  case jsonb_typeof(coalesce(value -> 'useUp', '[]'))
    when 'array' then coalesce(jsonb_array_length(value -> 'useUp'), 0) <= 5 and not jsonb_path_exists(coalesce(value -> 'useUp', '[]'), 'strict $[*] ? (@.type() != "string" || !(@ like_regex "^.{1,60}$"))')
    else false
  end
);

-- They are only for one week, so the usual choices never have them.
alter table public.households add constraint nothing_to_use_up_every_week check (not defaults::jsonb ? 'useUp');
