-- BR-8-B: the household hears that its list has changed. BR-8-C: nobody else does. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
/** Who was told what since the last time, and everything that they were told. */
create function pg_temp.told() returns table (who text, event text, payload jsonb) language sql security definer as $$
  with sent as (delete from realtime.messages where topic like '00000000-0000-0000-0000-0000000000%' returning *)
  select distinct right(topic, 2), event, payload - 'id' from sent where private order by 1, 2;
$$;

-- Anna and Ali live in household a with a child, Bo in household b.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'ali@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test');
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a2', 'adult', 1),
  ('aaaaaaaa-0000-0000-0000-000000000000', null, 'child_4_9', 0.7),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');

insert into public.checked_items (week, item, quantity) values ('2026-W53', 'salt', '');
select results_eq('select * from pg_temp.told()', $$values ('0a', 'checked_items', '{}'::jsonb), ('a2', 'checked_items', '{}')$$,
  'BR-8-B, BR-8-C en avbockning berättas för hushållets konton och inga andra, utan att säga vad det var');
delete from public.checked_items;
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'checked_items'), ('a2', 'checked_items')$$, 'BR-8-B även när avbockningen tas bort');

select public.save_own_recipe('cccccccc-0000-0000-0000-000000000000', 'Soppa', 20, 2, null, '[{"original": "salt", "status": "clear", "item": "salt", "amount": null, "unit": null}]');
select is_empty('select * from pg_temp.told()', 'BR-8 ett nytt recept ändrar ingen lista');
insert into public.week_recipes (week, recipe_id) values ('2026-W53', 'cccccccc-0000-0000-0000-000000000000');
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'week_recipes'), ('a2', 'week_recipes')$$, 'BR-8 ett valt recept ändrar listan');
update public.week_recipes set lunchboxes = 2;
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'week_recipes'), ('a2', 'week_recipes')$$, 'BR-3-A valda matlådor ändrar listan');
select public.save_own_recipe('cccccccc-0000-0000-0000-000000000000', 'Soppa', 20, 2, null, '[{"original": "peppar", "status": "clear", "item": "peppar", "amount": null, "unit": null}]');
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'recipes'), ('a2', 'recipes')$$, 'BR-8 nya ingredienser ändrar listan');
select public.change_week_plan('2026-W53', '{"adults": 3}');
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'week_plans'), ('a2', 'week_plans')$$, 'BR-8 hur många som äter ändrar listan');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', 'test-1', 'ICA Exempel', true);
insert into public.week_stores (week, chain, store_id) values ('2026-W53', 'ica', 'test-1');
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'week_stores'), ('a2', 'week_stores')$$, 'BR-6-A en vald butik ändrar listan för hela hushållet');
insert into public.corrected_prices (ware, chain, store_id, kronor) values ('salt', 'ica', 'test-1', 12);
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'corrected_prices'), ('a2', 'corrected_prices')$$, 'BR-6-C ett rättat pris ändrar listan för hela hushållet');
insert into public.own_items (id, text) values ('dddddddd-0000-0000-0000-000000000000', 'kaffe');
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'own_items'), ('a2', 'own_items')$$, 'BR-16-A en egen vara ändrar listan för hela hushållet');
insert into public.lists (id, name) values ('eeeeeeee-0000-0000-0000-000000000000', 'Apoteket');
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'lists'), ('a2', 'lists')$$, 'BR-16-D en ny lista berättas för hela hushållet');
delete from public.recipes where id = 'cccccccc-0000-0000-0000-000000000000';
select results_eq('select who, event from pg_temp.told()', $$values ('0a', 'week_recipes'), ('a2', 'week_recipes')$$, 'BR-8 ett borttaget recept försvinner ur listan');

select throws_ok('select private.tell_household()', '42501', null, 'BR-8-C ingen kan själv skicka i hushållets namn');

select * from finish();
rollback;
