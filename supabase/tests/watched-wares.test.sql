-- BR-18-A, BR-18-C: the wares that the household watches, and their campaigns. BR-8-C: they stay in the household. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
/** The scheduled jobs, which have the key with full access. */
create function pg_temp.be_the_job() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role": "service_role"}', true), set_config('role', 'service_role', true);
$$;
create function pg_temp.product(id text, more jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'gtin', null, 'name', 'Kaffe ' || id, 'brand', 'Exempel', 'category', 'Kaffe', 'amount', 450, 'unit', 'g', 'isForSale', true) || more;
$$;
create function pg_temp.price(id text, more jsonb default '{}') returns jsonb language sql as $$
  select pg_temp.product(id) || '{"price": 60, "wares": []}' || more;
$$;
create function pg_temp.offered() returns table (chain text, offered jsonb) language sql as $$
  select chain, jsonb_path_query_array(offers, '$[*].name') from public.watched_offers() order by chain;
$$;

-- Other tests may have left stores in the local database.
delete from public.stores;
delete from public.store_prices;

-- Anna and Ali live in household a, Bo in household b, and Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'ali@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id, has_store_prices) values
  ('aaaaaaaa-0000-0000-0000-000000000000', true),
  ('bbbbbbbb-0000-0000-0000-000000000000', true);
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a2', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true);
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.stores (chain, store_id, name, is_whole, has_card) values ('ica', '1', 'ICA Exempel', true, true), ('lidl', '3', 'Lidl Exempel', false, false);

select lives_ok($$insert into public.watched_wares (ware) values ('kaffe'), ('blöjor')$$, 'BR-18-C hushållet bevakar varor');
select results_eq('select ware, only_brand from public.watched_wares order by ware', $$values ('blöjor', null), ('kaffe', null)$$, 'BR-18-C från början räknas alla märken');
select throws_ok($$insert into public.watched_wares (ware) values (' ')$$, '23514', null, 'en bevakning har en vara');
select throws_ok($$insert into public.watched_wares (ware) values (repeat('a', 201))$$, '23514', null, 'en vara är ingen uppsats');
select throws_ok($$update public.watched_wares set ware = 'te'$$, '42501', null, 'en bevakning byter inte vara');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select ware from public.watched_wares order by ware', array['blöjor', 'kaffe'], 'BR-18-A hushållet delar bevakningarna');

-- The search. Diapers are not in our own price list.
select results_eq($$select ware from public.wares_to_search(array['smör'], '{"aaaaaaaa-0000-0000-0000-000000000000": ["mango"]}') where chain = 'ica'$$, array['blöjor', 'kaffe', 'mango', 'smör'], 'BR-18-C det bevakade söks först, även det som saknas i prislistan');
select pg_temp.be_the_job();
select set_eq($$select left(household_id::text, 1), ware from public.wares_to_search(array['smör']) where chain = 'ica'$$, $$values ('a', 'blöjor'), ('a', 'kaffe'), ('a', 'smör'), ('b', 'smör')$$, 'BR-8-C nattens jobb söker det bevakade bara i det egna hushållets butiker');

-- What the job for the prices gets.
select lives_ok($$select public.save_ware_search(ware, 'ica', '1', jsonb_build_array(pg_temp.product('1')), household::uuid, pg_temp.product('1'))
  from (values ('kaffe', 'aaaaaaaa-0000-0000-0000-000000000000'), ('smör', 'aaaaaaaa-0000-0000-0000-000000000000'), ('smör', 'bbbbbbbb-0000-0000-0000-000000000000')) as searched (ware, household)$$, 'sökningarna sparas');
select set_eq($$select link ->> 'ware', (link ->> 'isWatched')::boolean from public.stores_to_price(), jsonb_array_elements(links) as link$$, $$values ('kaffe', true), ('smör', false)$$, 'BR-18-C jobbet får veta vilka varor som är bevakade');

-- The campaigns. The job says what is on the shelf of a watched ware.
select lives_ok($$select public.save_store_prices('ica', '1', jsonb_build_array(
  pg_temp.price('1'),
  pg_temp.price('2', '{"offerPrice": 49, "normalPrice": 60, "shelfWares": ["kaffe"]}'),
  pg_temp.price('3', '{"offerPrice": 45, "normalPrice": 60, "brand": "Annat", "shelfWares": ["kaffe"]}'),
  pg_temp.price('4', '{"shelfWares": ["kaffe"]}'),
  pg_temp.price('5', '{"offerPrice": 9, "wares": ["smör"]}')), true)$$, 'jobbet sparar priserna, även utan shelfWares');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select * from pg_temp.offered()', $$values ('ica', '["Kaffe 2", "Kaffe 3"]'::jsonb), ('lidl', '[]')$$, 'BR-18-A alla märken på hyllan räknas, men bara kampanjer och bara det bevakade');
select results_eq($$select name, "storeId", "hasCard", offers #>> '{0,ware}', (offers #>> '{0,offerPrice}')::numeric from public.watched_offers() where chain = 'ica'$$, $$values ('ICA Exempel', '1', true, 'kaffe', 49::numeric)$$, 'BR-18-A butik, kort och pris följer med');
select results_eq($$select jsonb_path_query_array(prices, '$[*].name') from public.prices_for_list('2020-W53', array['kaffe']) where chain = 'ica'$$, $$values ('["Kaffe 1"]'::jsonb)$$, 'BR-6-B hyllan ändrar inte priserna på listan');

select lives_ok($$update public.watched_wares set only_brand = 'EXEMPEL' where ware = 'kaffe'$$, 'BR-18-C ett märke går att välja');
select results_eq('select * from pg_temp.offered()', $$values ('ica', '["Kaffe 2"]'::jsonb), ('lidl', '[]')$$, 'BR-18-C då räknas bara det märket, även om butiken skriver det med andra bokstäver');
update public.watched_wares set only_brand = null;

-- What is linked counts also without a shelf.
reset role;
update public.store_prices set offer_price = 50 where product_id = '1';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select * from pg_temp.offered()', $$values ('ica', '["Kaffe 1", "Kaffe 2", "Kaffe 3"]'::jsonb), ('lidl', '[]')$$, 'BR-18-A den kopplade varans egen kampanj räknas');
update public.store_wares set is_reviewed = true, product = null where ware = 'kaffe';
select results_eq('select * from pg_temp.offered()', $$values ('ica', '[]'::jsonb), ('lidl', '[]')$$, 'BR-18-A säger hushållet att butiken inte har varan räknas inget där');
update public.store_wares set product = hits -> 0 where ware = 'kaffe';

reset role;
update public.store_prices set offer_ends_on = (now() at time zone 'Europe/Stockholm')::date - 1 where product_id = '2';
update public.store_prices set offer_ends_on = (now() at time zone 'Europe/Stockholm')::date where product_id = '3';
update public.store_prices set fetched_at = now() - interval '4 days 1 hour' where product_id = '1';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select * from pg_temp.offered()', $$values ('ica', '["Kaffe 3"]'::jsonb), ('lidl', '[]')$$, 'BR-18-A en kampanj som har gått ut räknas inte, men en som gäller i dag');
update public.stores set is_chosen = false where chain = 'ica';
select results_eq('select * from pg_temp.offered()', $$values ('lidl', '[]'::jsonb)$$, 'BR-18-A bara de valda butikerna räknas');
update public.stores set is_chosen = true;

-- Bo has the same store.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.watched_wares', 'BR-8-C ett annat hushåll får noll rader');
select results_eq('select * from pg_temp.offered()', $$values ('ica', '[]'::jsonb)$$, 'BR-8-C ett annat hushåll ser inte vad som är bevakat');
select throws_ok($$insert into public.watched_wares (household_id, ware) values ('aaaaaaaa-0000-0000-0000-000000000000', 'te')$$, '42501', null, 'BR-8-C det går inte att bevaka åt det andra hushållet');
select lives_ok($$insert into public.watched_wares (ware) values ('kaffe')$$, 'BR-8-C samma vara går att bevaka i båda');
-- Without "where" only the rules themselves apply.
select lives_ok($$update public.watched_wares set only_brand = 'ändrat'$$, 'BR-8-C ändra utan villkor är tillåtet');
select lives_ok('delete from public.watched_wares', 'BR-8-C ta bort utan villkor är tillåtet');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select ware, only_brand from public.watched_wares order by ware', $$values ('blöjor', null), ('kaffe', null)$$, 'BR-8-C men det rör inte det andra hushållets bevakningar');

-- The rows of a day at Primat.
select lives_ok($$insert into public.watched_wares (ware) select 'vara ' || number from generate_series(1, 28) as number$$, 'BR-18-C 30 varor går att bevaka');
select throws_ok($$insert into public.watched_wares (ware) values ('en till')$$, '23514', null, 'BR-18-C men inte fler, eftersom raderna hos Primat är begränsade');
select lives_ok($$insert into public.watched_wares (ware) values ('kaffe') on conflict do nothing$$, 'BR-18-C en vara som redan är bevakad är inte en till');
select lives_ok($$delete from public.watched_wares where ware like 'vara %'$$, 'BR-18-C det går att sluta bevaka');
select throws_ok($$insert into public.watched_wares (ware) select 'vara ' || number from generate_series(1, 29) as number$$, '23514', null, 'BR-18-C gränsen gäller även många på en gång');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.watched_wares', 'BR-8-C ett konto utan hushåll ser inga bevakningar');
select is_empty('select * from public.watched_offers()', 'BR-8-C ett konto utan hushåll får inga kampanjer');
select throws_ok($$insert into public.watched_wares (ware) values ('kaffe')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte bevaka');
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query) from unnest(array['select * from public.watched_wares', 'select * from public.watched_offers()']) as query;

reset role;
delete from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000000';
select is_empty($$select * from public.watched_wares where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, 'BR-19-C bevakningarna försvinner med hushållet');

select * from finish();
rollback;
