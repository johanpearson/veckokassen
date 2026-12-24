-- The choices for the week. A week without a row has the choices of the latest week before it.
create table public.week_plans (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  week text check (week ~ '^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$'),
  -- A key that is missing has never been chosen, and gets the app's default.
  preferences jsonb not null,
  primary key (household_id, week),
  constraint only_known_choices check (jsonb_typeof(preferences) = 'object' and preferences - '{adults,children,dinners}'::text[] = '{}'),
  constraint adults_from_1_to_12 check (coalesce(preferences -> 'adults', '1') = any ('{1,2,3,4,5,6,7,8,9,10,11,12}'::jsonb[])),
  constraint dinners_from_1_to_7 check (coalesce(preferences -> 'dinners', '1') = any ('{1,2,3,4,5,6,7}'::jsonb[])),
  -- One age for each child, with the same words as ChildAge in packages/domain.
  constraint at_most_12_children check (
    case jsonb_typeof(coalesce(preferences -> 'children', '[]'))
      when 'array' then preferences -> 'children' <@ '["child_1_3", "child_4_9", "child_10_17"]' and jsonb_array_length(preferences -> 'children') <= 12
      else false
    end
  )
);

alter table public.week_plans enable row level security;
revoke all on public.week_plans from anon, authenticated, service_role;
grant select, insert (week, preferences), update (preferences) on public.week_plans to authenticated;

create policy "Members see their household's choices" on public.week_plans
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members choose for their household" on public.week_plans
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change their household's choices" on public.week_plans
  for update to authenticated using (household_id = (select private.my_household_id()));

-- Only changes the given choices, so that two people can change different things at the same time. Runs with the caller's own rights.
create function public.change_week_plan(week text, change jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  insert into public.week_plans as plan (week, preferences)
    values (
      change_week_plan.week,
      coalesce(
        (select latest.preferences from public.week_plans as latest where latest.week <= change_week_plan.week order by latest.week desc limit 1),
        '{}'
      ) || change_week_plan.change
    )
    on conflict (household_id, week) do update set preferences = plan.preferences || change_week_plan.change
    returning plan.preferences
$$;
revoke execute on function public.change_week_plan from public, anon, service_role;
grant execute on function public.change_week_plan to authenticated;
