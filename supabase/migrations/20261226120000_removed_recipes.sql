-- Recipes that ReceptAPI has removed must be gone here within 30 days, see docs/sources/receptapi.md. We may keep the name, so that a week can say what is missing.
create table public.removed_recipes (
  household_id uuid references public.households on delete cascade,
  week text check (week ~ '^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$'),
  title text not null,
  primary key (household_id, week, title)
);

alter table public.removed_recipes enable row level security;
revoke all on public.removed_recipes from anon, authenticated, service_role;
grant select on public.removed_recipes to authenticated;

create policy "Members see what has been removed from their household's weeks" on public.removed_recipes
  for select to authenticated using (household_id = (select private.my_household_id()));

-- When we last deleted what ReceptAPI has removed. null: never.
alter table private.receptapi add column removals_checked_at timestamptz;

-- null: every recipe from ReceptAPI. Returns how many were deleted. Week_recipes, ingredients, hearts and notes go with the recipe.
create function private.delete_receptapi_recipes(slugs text[]) returns integer
language plpgsql set search_path = '' as $$
declare
  deleted integer;
begin
  -- Nobody can choose a recipe between the two statements, since that needs a lock on the same row.
  perform from public.recipes where receptapi_slug is not null and (slugs is null or receptapi_slug = any (slugs)) for update;
  insert into public.removed_recipes (household_id, week, title)
    select chosen.household_id, chosen.week, recipe.title
    from public.week_recipes as chosen join public.recipes as recipe on recipe.id = chosen.recipe_id
    where recipe.receptapi_slug is not null and (slugs is null or recipe.receptapi_slug = any (slugs))
    on conflict do nothing;
  delete from public.recipes where receptapi_slug is not null and (slugs is null or receptapi_slug = any (slugs));
  get diagnostics deleted = row_count;
  return deleted;
end
$$;

-- For the day the key ends, see docs/SETUP.md. Only Johan can run it, in the SQL Editor.
create function private.remove_everything_from_receptapi() returns integer
language sql set search_path = '' as $$
  update private.receptapi set is_on = false where is_only_row;
  select private.delete_receptapi_recipes(null);
$$;

-- The job in .github/workflows/radera-borttagna-recept.yml asks this every night. "free" once a week, or the night after a failure.
-- Also when the source is off, since what is saved must be deleted all the same.
create function public.claim_receptapi_removals() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date;
  state private.receptapi;
begin
  -- The database does it every night too, see 20261226100000_receptapi.sql. Here in case that stops.
  perform private.remove_unchosen_recipes(interval '29 days');
  select * into state from private.receptapi for update;
  -- Every sixth night, so that it is never more than a week, whatever time the last one started.
  if state.removals_checked_at > now() - interval '5 days 12 hours' or not exists (select from public.recipes where receptapi_slug is not null) then
    return jsonb_build_object('status', 'done');
  end if;
  if state.refused_status is not null then return jsonb_build_object('status', 'refused'); end if;
  if state.busy_until > now() then return jsonb_build_object('status', 'busy'); end if;
  if state.day < today then state.calls := 0; end if;
  if state.calls >= 100 then return jsonb_build_object('status', 'usedUp'); end if;
  update private.receptapi set day = today, calls = state.calls + 1, busy_until = now() + interval '60 seconds' where is_only_row;
  -- A week extra, in case ReceptAPI lists something late.
  return jsonb_build_object('status', 'free', 'since', (coalesce(
    state.removals_checked_at - interval '7 days',
    (select min(added_at) from public.recipes where receptapi_slug is not null)
  ) at time zone 'utc')::date);
end
$$;

-- Ends the job's visit when it went well. Returns how many recipes were deleted, in all households.
create function public.remove_receptapi_recipes(slugs text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  -- Without a list it would be every recipe.
  deleted integer := private.delete_receptapi_recipes(coalesce(slugs, '{}'));
begin
  update private.receptapi set removals_checked_at = now(), busy_until = null where is_only_row;
  return deleted;
end
$$;

-- The same as before, but the job can also end its visit with it.
create or replace function public.release_receptapi(refused_status integer default null, is_used_up boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_household_id() is null and auth.role() is distinct from 'service_role' then
    raise insufficient_privilege using message = 'Only members can ask for recipes';
  end if;
  update private.receptapi as state set
      busy_until = null,
      refused_status = coalesce(state.refused_status, release_receptapi.refused_status),
      day = case when release_receptapi.is_used_up then (now() at time zone 'utc')::date else state.day end,
      calls = case when release_receptapi.is_used_up then 100 else state.calls end
    where state.is_only_row;
end
$$;

-- For the start screen. No row when the household has nothing from ReceptAPI.
create function public.receptapi_removals_check() returns table (checked_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select removals_checked_at from private.receptapi
    where exists (select from public.recipes where household_id = private.my_household_id() and receptapi_slug is not null)
$$;

revoke execute on function private.delete_receptapi_recipes, private.remove_everything_from_receptapi, public.claim_receptapi_removals, public.remove_receptapi_recipes, public.receptapi_removals_check
  from public, anon, authenticated, service_role;
grant execute on function public.claim_receptapi_removals, public.remove_receptapi_recipes, public.release_receptapi to service_role;
grant execute on function public.receptapi_removals_check to authenticated;
