-- The day of each dish. 1 is Monday. null: the week has more dishes than days, and then the app shows the dish after Sunday.
alter table public.week_recipes add column day smallint check (day between 1 and 7);

-- Weeks from before have the days that the app showed.
update public.week_recipes as dish set day = placed.day
  from (select household_id, week, recipe_id, row_number() over (partition by household_id, week order by added_at, recipe_id) as day from public.week_recipes) as placed
  where (dish.household_id, dish.week, dish.recipe_id) = (placed.household_id, placed.week, placed.recipe_id) and placed.day <= 7;

-- Deferrable, so that two dishes can change days in one statement.
alter table public.week_recipes add constraint one_dish_a_day unique (household_id, week, day) deferrable;
-- 0 is only for whoever says no day, like an older version of the app, and is never saved. A dish that is put back without a day keeps null.
alter table public.week_recipes alter column day set default 0;
grant insert (day), update (day) on public.week_recipes to authenticated;

-- One at a time for each household and week, so that two people who change it at once do not work from the same days.
create function private.lock_week(household uuid, week text) returns void
language sql set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended(household || week, 0))
$$;

-- Someone else can have taken the day just before. Then the dish gets the next free one, or none, but it is never lost.
-- An older version of the app gets the first free one as before. Runs with the caller's own rights.
create function private.place_dish() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.day is null then return new; end if;
  perform private.lock_week(new.household_id, new.week);
  new.day := (
    select min(free.day) from generate_series(greatest(new.day, 1), 7) as free (day)
      where not exists (
        select from public.week_recipes as other
          where other.household_id = new.household_id and other.week = new.week and other.day = free.day and other.recipe_id <> new.recipe_id
      )
  );
  return new;
end
$$;
create trigger place_dish before insert on public.week_recipes
  for each row execute function private.place_dish();

-- Moves a dish. One that is there already gets the day that this one had. false when somebody has removed the dish.
-- Runs with the caller's own rights, so only the household's own rows are there.
create function public.move_dish(week text, recipe_id uuid, day integer) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  before smallint;
begin
  perform private.lock_week(private.my_household_id(), move_dish.week);
  select dish.day into before from public.week_recipes as dish where dish.week = move_dish.week and dish.recipe_id = move_dish.recipe_id;
  if not found then return false; end if;
  update public.week_recipes as dish set day = case when dish.recipe_id = move_dish.recipe_id then move_dish.day else before end
    where dish.week = move_dish.week and (dish.recipe_id = move_dish.recipe_id or dish.day = move_dish.day);
  return true;
end
$$;

-- Lays out the week: takes away the removed recipes, and puts the placed ones ([{"id", "day"}]) on their days. The others stay. All or nothing.
create function public.change_week(week text, placed jsonb, removed uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform private.lock_week(private.my_household_id(), change_week.week);
  delete from public.week_recipes as dish where dish.week = change_week.week and dish.recipe_id = any (change_week.removed);
  -- Those that are there already leave their days first, or they would be in the way of each other.
  update public.week_recipes as dish set day = null
    where dish.week = change_week.week and dish.recipe_id in (select each.id from jsonb_to_recordset(change_week.placed) as each (id uuid));
  insert into public.week_recipes (week, recipe_id, day)
    select change_week.week, each.id, each.day from jsonb_to_recordset(change_week.placed) as each (id uuid, day smallint) order by each.day
    on conflict on constraint week_recipes_pkey do update set day = excluded.day;
end
$$;

revoke execute on function private.lock_week, private.place_dish, public.move_dish, public.change_week from public, anon, authenticated, service_role;
grant execute on function private.lock_week, public.move_dish, public.change_week to authenticated;
