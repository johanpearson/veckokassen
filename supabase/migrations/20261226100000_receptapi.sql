-- Recipes from ReceptAPI, see docs/sources/receptapi.md. They are the household's own rows from the start, so the week, the recipe page and the list work as for other recipes.
alter table public.recipes
  -- ReceptAPI's own name for the recipe. null: from somewhere else.
  add column receptapi_slug text check (receptapi_slug <> ''),
  -- What ReceptAPI says that it contains. It can only leave out more recipes, never show that one is safe. The same words as in the table exclusions.
  add column stated_allergies text[] not null default '{}'
    check (stated_allergies <@ '{jordnötter,nötter,mjölk,ägg,gluten,fisk,skaldjur,soja,sesam,selleri,senap,lupin,sulfit}'),
  add column added_at timestamptz not null default now(),
  add constraint from_receptapi_has_household_and_source check (receptapi_slug is null or (household_id is not null and source_url is not null)),
  add unique (household_id, receptapi_slug),
  drop constraint recipes_household_id_source_url_key;
-- The same page from a link is a recipe of its own, since only what came from ReceptAPI must be deleted when they say so.
create unique index one_recipe_per_link on public.recipes (household_id, source_url) where receptapi_slug is null;
grant insert (receptapi_slug, stated_allergies) on public.recipes to authenticated;

-- The same as before, but only for recipes from a link.
create or replace function public.save_recipe(title text, source_url text, minutes integer, servings integer, ingredients jsonb, tags text[] default null) returns uuid
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
declare
  saved_id uuid;
begin
  insert into public.recipes (household_id, title, source_url, minutes, servings, tags)
    values (private.my_household_id(), save_recipe.title, save_recipe.source_url, save_recipe.minutes, save_recipe.servings, save_recipe.tags)
    on conflict (household_id, source_url) where receptapi_slug is null
      do update set title = excluded.title, minutes = excluded.minutes, servings = excluded.servings, tags = coalesce(excluded.tags, recipes.tags)
    returning id into saved_id;

  perform private.replace_ingredients(saved_id, save_recipe.ingredients);
  insert into public.saved_recipes (household_id, recipe_id) values (private.my_household_id(), saved_id) on conflict do nothing;
  return saved_id;
end
$$;

-- Without a heart, since nobody has chosen it yet. A recipe with an unsure row is never suggested, but saved so that it is not fetched again.
-- Returns false when the household has the recipe already.
create function public.save_receptapi_recipe(slug text, title text, source_url text, minutes integer, servings integer, allergens text[], ingredients jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
declare
  saved_id uuid;
begin
  if exists (select from public.recipes where household_id = private.my_household_id() and source_url = save_receptapi_recipe.source_url) then return false; end if;
  insert into public.recipes (household_id, title, source_url, minutes, servings, receptapi_slug, stated_allergies)
    values (private.my_household_id(), save_receptapi_recipe.title, save_receptapi_recipe.source_url, save_receptapi_recipe.minutes, save_receptapi_recipe.servings, save_receptapi_recipe.slug, save_receptapi_recipe.allergens)
    on conflict do nothing
    returning id into saved_id;
  if saved_id is null then return false; end if;
  insert into public.recipe_ingredients (recipe_id, position, original, status, item, amount, unit)
    select saved_id, written.position, new.original, new.status, new.item, new.amount, new.unit
    from jsonb_array_elements(save_receptapi_recipe.ingredients) with ordinality as written (ingredient, position),
      jsonb_populate_record(null::public.recipe_ingredients, written.ingredient) as new;
  return true;
end
$$;

-- One row for everyone, since all households share the key. Only the functions below reach it.
create table private.receptapi (
  is_only_row boolean primary key default true check (is_only_row),
  -- Johan turns it on, see docs/SETUP.md.
  is_on boolean not null default false,
  day date not null default '-infinity',
  -- Counted before they are made, so there can be fewer in reality.
  calls integer not null default 0,
  busy_until timestamptz,
  -- Set when ReceptAPI has said no. Only Johan can clear it.
  refused_status integer
);
insert into private.receptapi default values;
alter table private.receptapi enable row level security;
revoke all on private.receptapi from public, anon, authenticated, service_role;

-- The app asks this first, so that nothing is started when there is no use. Only "free" allows a visit.
create function public.receptapi_status() returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.my_household_id() is null then
    raise insufficient_privilege using message = 'Only members can ask for recipes';
  end if;
  return (
    select case
      when not is_on then 'off'
      when refused_status is not null then 'refused'
      when busy_until > now() then 'busy'
      when day = (now() at time zone 'utc')::date and calls >= 90 then 'usedUp'
      else 'free'
    end from private.receptapi
  );
end
$$;

-- Ask this before every visit. Security definer, because nobody may change the count themselves.
-- A member who calls these without visiting ReceptAPI can stop the visits for everyone or let two run at once, but never get more calls or undo a refusal.
create function public.claim_receptapi(calls integer) returns text
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  today date := (now() at time zone 'utc')::date;
  status text;
  used integer;
begin
  if claim_receptapi.calls is null or claim_receptapi.calls < 1 then
    raise check_violation using message = 'Calls cannot be given back';
  end if;
  perform from private.receptapi for update;
  status := public.receptapi_status();
  if status <> 'free' then return status; end if;
  select claim_receptapi.calls + case when day = today then calls else 0 end into used from private.receptapi;
  -- ReceptAPI gives 100 calls a day. The rest is for asking what they have removed.
  if used > 90 then return 'usedUp'; end if;
  -- Longer than the edge function runs, so that a visit that was cut off does not stop the next one for long.
  -- The API refuses an update without "where".
  update private.receptapi set day = today, calls = used, busy_until = now() + interval '60 seconds' where is_only_row;
  return 'free';
end
$$;

create function public.release_receptapi(refused_status integer default null, is_used_up boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_household_id() is null then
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

revoke execute on function public.save_receptapi_recipe, public.receptapi_status, public.claim_receptapi, public.release_receptapi from public, anon, service_role;
grant execute on function public.save_receptapi_recipe, public.receptapi_status, public.claim_receptapi, public.release_receptapi to authenticated;

-- ReceptAPI lets us keep what somebody has chosen, and the rest for at most 30 days. Notes are the household's own, so they count as a choice.
create function private.remove_unchosen_recipes(older_than interval) returns void
language sql set search_path = '' as $$
  delete from public.recipes as recipe
    where receptapi_slug is not null and added_at <= now() - older_than
      and not exists (select from public.week_recipes where recipe_id = recipe.id)
      and not exists (select from public.saved_recipes where recipe_id = recipe.id)
      and not exists (select from public.recipe_notes where recipe_id = recipe.id)
$$;
revoke execute on function private.remove_unchosen_recipes from public, anon, authenticated, service_role;

create extension if not exists pg_cron with schema pg_catalog;
-- Every night, so 29 days here is never more than 30.
select cron.schedule('radera-ovalda-recept', '17 3 * * *', $$select private.remove_unchosen_recipes(interval '29 days')$$);
