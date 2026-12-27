-- The household's usual choices, in households.defaults. A week without choices of its own has them.

-- The same choices with the same limits, for a week and for the household. A key that is missing has never been chosen, and gets the app's default.
create domain public.plan_choices as jsonb
  constraint only_known_choices check (
    jsonb_typeof(value) = 'object'
    and value - '{adults,children,dinners,lunchboxes,fisk,vego,kyckling,nöt,fläsk,snabb,enkel,långkok,matlåda,priceLevel,budget}'::text[] = '{}'
  )
  constraint adults_from_1_to_12 check (coalesce(value -> 'adults', '1') = any ('{1,2,3,4,5,6,7,8,9,10,11,12}'::jsonb[]))
  constraint dinners_from_1_to_7 check (coalesce(value -> 'dinners', '1') = any ('{1,2,3,4,5,6,7}'::jsonb[]))
  constraint lunchboxes_from_0_to_12 check (coalesce(value -> 'lunchboxes', '0') = any ('{0,1,2,3,4,5,6,7,8,9,10,11,12}'::jsonb[]))
  -- One age for each child, with the same words as ChildAge in packages/domain.
  constraint at_most_12_children check (
    case jsonb_typeof(coalesce(value -> 'children', '[]'))
      when 'array' then value -> 'children' <@ '["child_1_3", "child_4_9", "child_10_17"]' and jsonb_array_length(value -> 'children') <= 12
      else false
    end
  )
  -- The same words as countedTypes in packages/domain. null: any number.
  constraint frequencies_from_0_to_3 check (
    array[
      coalesce(value -> 'fisk', 'null'),
      coalesce(value -> 'vego', 'null'),
      coalesce(value -> 'kyckling', 'null'),
      coalesce(value -> 'nöt', 'null'),
      coalesce(value -> 'fläsk', 'null')
    ] <@ '{0,1,2,3,"null"}'::jsonb[]
  )
  -- The same words as wishedStyles in packages/domain.
  constraint styles_are_chosen_or_not check (
    array[
      coalesce(value -> 'snabb', 'false'),
      coalesce(value -> 'enkel', 'false'),
      coalesce(value -> 'långkok', 'false'),
      coalesce(value -> 'matlåda', 'false')
    ] <@ '{true,false}'::jsonb[]
  )
  constraint known_price_level check (coalesce(value -> 'priceLevel', '"any"') in ('"budget"', '"cheapest"', '"any"'))
  -- In whole kronor. Kept when the household chooses something else than a budget, to be there if it changes back.
  constraint budget_from_1_to_99999 check (
    case jsonb_typeof(coalesce(value -> 'budget', '1'))
      when 'number' then coalesce(value -> 'budget', '1')::numeric between 1 and 99999 and coalesce(value -> 'budget', '1')::numeric % 1 = 0
      else false
    end
  );

alter table public.week_plans
  drop constraint only_known_choices,
  drop constraint adults_from_1_to_12,
  drop constraint dinners_from_1_to_7,
  drop constraint lunchboxes_from_0_to_12,
  drop constraint at_most_12_children,
  drop constraint frequencies_from_0_to_3,
  drop constraint styles_are_chosen_or_not,
  drop constraint known_price_level,
  drop constraint budget_from_1_to_99999,
  alter column preferences type public.plan_choices;

-- Nothing has used it before.
update public.households set defaults = '{}' where defaults <> '{}';
alter table public.households
  drop constraint households_defaults_check,
  alter column defaults type public.plan_choices;

-- Weeks with recipes had the choices of the latest week before them, and keep those.
insert into public.week_plans (household_id, week, preferences)
  select planned.household_id, planned.week, coalesce(
      (select latest.preferences from public.week_plans as latest where latest.household_id = planned.household_id and latest.week < planned.week order by latest.week desc limit 1),
      '{}'
    )
    from (select distinct household_id, week from public.week_recipes) as planned
  on conflict do nothing;

-- The household's latest choices become the usual ones.
update public.households as household set defaults = latest.preferences
  from (select distinct on (household_id) household_id, preferences from public.week_plans order by household_id, week desc) as latest
  where latest.household_id = household.id;

-- Weeks that already have recipes keep the choices that they had.
-- Security definer, because members may not say which household a row is for. Only the changed household's own weeks are there.
create function private.keep_planned_weeks() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.week_plans (household_id, week, preferences)
    select distinct new.id, dish.week, old.defaults from public.week_recipes as dish where dish.household_id = new.id
    on conflict do nothing;
  return null;
end
$$;
revoke execute on function private.keep_planned_weeks from public;
create trigger keep_planned_weeks after update of defaults on public.households
  for each row when (old.defaults is distinct from new.defaults) execute function private.keep_planned_weeks();

-- Only changes the given choices, as change_week_plan does. null without a household. Runs with the caller's own rights.
create function public.change_usual_plan(change jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  update public.households as household set defaults = household.defaults || change_usual_plan.change
    where household.id = (select private.my_household_id())
    returning household.defaults
$$;
revoke execute on function public.change_usual_plan from public, anon, service_role;
grant execute on function public.change_usual_plan to authenticated;

-- A week that has no choices of its own starts with the usual ones, and no longer with those of the week before.
create or replace function public.change_week_plan(week text, change jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  insert into public.week_plans as plan (week, preferences)
    values (
      change_week_plan.week,
      coalesce((select household.defaults from public.households as household where household.id = (select private.my_household_id())), '{}') || change_week_plan.change
    )
    on conflict (household_id, week) do update set preferences = plan.preferences || change_week_plan.change
    returning plan.preferences
$$;
