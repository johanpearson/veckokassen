-- BR-6-B: wares in this week's and next week's recipes are searched first, also those that our own price list lacks. BR-8-C: only in the household's own stores. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.be_the_job() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role": "service_role"}', true), set_config('role', 'service_role', true);
$$;
create function pg_temp.week_in(days integer) returns text language sql as $$
  select to_char((now() at time zone 'Europe/Stockholm')::date + days, 'IYYY"-W"IW');
$$;
/** A recipe in a week, with 300 g of the ware and a row that the app has skipped. */
create function pg_temp.choose(ware text, days integer) returns void language plpgsql as $$
declare
  saved_id uuid := public.save_recipe(ware, 'https://exempel.se/' || ware, 20, 2, jsonb_build_array(
    jsonb_build_object('original', '300 g ' || ware, 'status', 'clear', 'item', ware, 'amount', 300, 'unit', 'g'),
    jsonb_build_object('original', 'Till servering:', 'status', 'skipped')));
begin
  insert into public.week_recipes (week, recipe_id) values (pg_temp.week_in(days), saved_id);
end
$$;
create function pg_temp.items() returns table (household text, items jsonb) language sql as $$
  select left(household_id::text, 1), jsonb_path_query_array(ingredients, '$[*].item') from public.ingredients_to_search() order by 1;
$$;

-- Other tests may have left something in the local database.
delete from public.stores;
delete from public.store_prices;
delete from public.week_recipes;

-- Anna lives in household a, Bo in household b, and Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id, has_store_prices) values
  ('aaaaaaaa-0000-0000-0000-000000000000', true),
  ('bbbbbbbb-0000-0000-0000-000000000000', true);
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true);
select pg_temp.choose('kålrot', 0);
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true), ('citygross', '2', 'City Gross Exempel', true);
select pg_temp.choose('drakfrukt', 0), pg_temp.choose('jordärtskocka', 7), pg_temp.choose('mangold', 14), pg_temp.choose('svartrot', -7);

-- The rows that the function makes a shopping list of.
select results_eq('select * from pg_temp.items()', $$values ('a', '["drakfrukt", "jordärtskocka"]'::jsonb)$$, 'BR-6-B den här veckans varor kommer före nästa veckas, och en medlem ser bara det egna hushållets');
select results_eq('select ingredients -> 0 from public.ingredients_to_search()', $$values ('{"item": "drakfrukt", "amount": 300, "unit": "g"}'::jsonb)$$, 'BR-6-B raden har det som listan behöver');
select pg_temp.be_the_job();
select results_eq('select * from pg_temp.items()', $$values ('a', '["drakfrukt", "jordärtskocka"]'::jsonb), ('b', '["kålrot"]')$$, 'BR-6-B jobbet får alla hushålls varor, vart och ett för sig');

-- What is left to search.
create function pg_temp.left_to_search() returns table (household text, ware text, chain text, how_many bigint) language sql as $$
  select left(household_id::text, 1), ware, chain, left_to_search
    from public.wares_to_search(array['smör', 'ägg'], '{"aaaaaaaa-0000-0000-0000-000000000000": ["drakfrukt", "ägg"], "bbbbbbbb-0000-0000-0000-000000000000": ["kålrot"]}');
$$;
select results_eq($$select household, ware, chain, how_many from pg_temp.left_to_search() limit 6$$,
  $$values ('a', 'drakfrukt', 'citygross', 9::bigint), ('a', 'drakfrukt', 'ica', 9), ('b', 'kålrot', 'ica', 9), ('a', 'ägg', 'citygross', 9), ('a', 'ägg', 'ica', 9), ('b', 'smör', 'ica', 9)$$,
  'BR-6-B varorna i recepten söks först, bara i det egna hushållets butiker och bara en gång');
select results_eq($$select ware from pg_temp.left_to_search() where household = 'a' and chain = 'ica'$$, $$values ('drakfrukt'), ('ägg'), ('smör')$$, 'BR-6 resten av prislistan söks efter recepten');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty($$select * from pg_temp.left_to_search() where household <> 'a'$$, 'BR-8-C en medlem söker inte åt ett annat hushåll');

-- A certain hit gives the ware the price of the store.
select pg_temp.be_the_job();
select public.save_ware_search('drakfrukt', 'ica', '1', hits, 'aaaaaaaa-0000-0000-0000-000000000000', hits -> 0)
  from (select '[{"id": "7", "gtin": "0123", "name": "Drakfrukt", "brand": null, "amount": 500, "unit": "g", "isForSale": true}]'::jsonb as hits) as found;
select results_eq($$select ware from pg_temp.left_to_search() where household = 'a' and chain = 'ica'$$, $$values ('ägg'), ('smör')$$, 'BR-6 en vara söks bara en gång i varje butik');
select public.save_store_prices('ica', '1', '[{"id": "7", "gtin": "0123", "name": "Drakfrukt", "brand": null, "category": "Frukt", "amount": 500, "unit": "g", "price": 20, "wares": []}]', true);
create function pg_temp.priced(with_searched boolean) returns table (ware text) language sql as $$
  select each ->> 'ware' from public.prices_for_list(pg_temp.week_in(0), array['smör'], with_searched), jsonb_array_elements(prices) as each;
$$;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select * from pg_temp.priced(true)', $$values ('drakfrukt')$$, 'BR-6-B veckan får priset även på det som bara hushållet har sökt');
select is_empty('select * from pg_temp.priced(false)', 'BR-6-B listan får bara det som den frågar efter');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from pg_temp.priced(true)', 'BR-8-C ett annat hushåll får inget av vad vi har sökt');

-- An account without a household, and signed out.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.ingredients_to_search()', 'BR-8-C ett konto utan hushåll får inga ingredienser');
select is_empty('select * from pg_temp.left_to_search()', 'BR-8-C ett konto utan hushåll har inget att söka');
select set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query) from unnest(array[
  'select * from public.ingredients_to_search()', $$select * from public.wares_to_search(array['smör'], '{}')$$, $$select * from public.prices_for_list('2026-W53', array['smör'], true)$$]) as query;

select * from finish();
rollback;
