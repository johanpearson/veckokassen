-- BR-6-F: the app links certain hits by itself in the stores that have everything. The household's own answer goes first. BR-8-C: the links stay in the household. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.be_the_job() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role": "service_role"}', true), set_config('role', 'service_role', true);
$$;
create function pg_temp.hit(id text, name text, more jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'gtin', null, 'name', name, 'brand', null, 'amount', 500, 'unit', 'g', 'isForSale', true) || more;
$$;
create function pg_temp.links() returns table (ware text, chain text, is_reviewed boolean, product text) language sql as $$
  select ware, chain, is_reviewed, product ->> 'id' from public.store_wares order by ware collate "C", chain;
$$;

-- Other tests may have left stores in the local database.
delete from public.stores;
delete from public.store_prices;

-- Anna lives in household a, Bo in household b.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test');
insert into public.households (id, has_store_prices) values
  ('aaaaaaaa-0000-0000-0000-000000000000', true),
  ('bbbbbbbb-0000-0000-0000-000000000000', true);
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);
insert into public.stores (household_id, chain, store_id, name, is_whole)
  select household.id, store.* from public.households as household,
    (values ('ica', '1', 'ICA Exempel', true), ('citygross', '3', 'City Gross Exempel', true), ('lidl', '4', 'Lidl Exempel', false), ('coop', '5', 'Coop Exempel', false)) as store
  where household.id in ('aaaaaaaa-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000');

-- A new search.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select public.save_ware_search('smör', chain, store_id, jsonb_build_array(pg_temp.hit('6', 'Smörgås'), pg_temp.hit('7', 'Smör', '{"gtin": "0123"}')), certain => pg_temp.hit('7', 'Smör', '{"gtin": "0123"}')) from public.stores where chain <> 'citygross'$$, 'sökningar sparas');
select lives_ok($$select public.save_ware_search('gurka', 'ica', '1', jsonb_build_array(pg_temp.hit('8', 'Gurkmix')))$$, 'en sökning utan säker träff sparas');
select results_eq('select * from pg_temp.links()',
  $$values ('gurka', 'ica', false, null), ('smör', 'coop', false, null), ('smör', 'ica', false, '7'), ('smör', 'lidl', false, null)$$,
  'BR-6-F en säker träff kopplas där hela sortimentet finns, men inte i Lidl och Coop, och en osäker väntar på hushållet');
select lives_ok($$select public.save_ware_search('smör', 'citygross', '3', jsonb_build_array(pg_temp.hit('9', 'Smör Rullat', '{"gtin": "0123"}'), pg_temp.hit('10', 'Smör')), certain => pg_temp.hit('10', 'Smör'))$$, 'samma streckkod finns i nästa butik');
select results_eq($$select is_reviewed, product from pg_temp.links() where chain = 'citygross'$$, $$values (false, '10')$$, 'BR-6-F det appen har kopplat räknas inte som godkänt i en annan butik');
select throws_ok($$select public.save_ware_search('ost', 'ica', '1', '[]', certain => pg_temp.hit('7', 'Ost'))$$, '23514', null, 'BR-6-F bara något som sökningen gav går att koppla');
select lives_ok($$insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product) values ('ost', 'ica', '1', jsonb_build_array(pg_temp.hit('1', 'Prästost', '{"gtin": "0555"}')), true, pg_temp.hit('1', 'Prästost', '{"gtin": "0555"}'))$$, 'hushållet godkänner en ost');
select lives_ok($$select public.save_ware_search('ost', 'citygross', '3', jsonb_build_array(pg_temp.hit('2', 'Ost'), pg_temp.hit('3', 'Prästost', '{"gtin": "0555"}')), certain => pg_temp.hit('2', 'Ost'))$$, 'och den finns i nästa butik');
select results_eq($$select is_reviewed, product from pg_temp.links() where ware = 'ost' and chain = 'citygross'$$, $$values (true, '3')$$, 'BR-6-F det hushållet har godkänt i en annan butik går före den säkra träffen');

-- The household's own answer.
select lives_ok($$update public.store_wares set is_reviewed = true, product = null where ware = 'smör' and chain = 'ica'$$, 'hushållet svarar att varan inte finns');
select lives_ok($$select public.save_ware_search('smör', 'ica', '1', jsonb_build_array(pg_temp.hit('7', 'Smör')), certain => pg_temp.hit('7', 'Smör'))$$, 'en ny sökning');
select results_eq($$select is_reviewed, product from pg_temp.links() where ware = 'smör' and chain = 'ica'$$, $$values (true, null::text)$$, 'BR-6-F en automatisk koppling skriver aldrig över svaret att varan inte finns');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from pg_temp.links()', 'BR-8-C ett hushåll får inte kopplingar från ett annat hushåll');

-- The prices. Bo's store has the same number, and Bo has not answered.
select pg_temp.be_the_job();
select lives_ok($$select public.save_ware_search('smör', 'ica', '1', jsonb_build_array(pg_temp.hit('7', 'Smör')), 'bbbbbbbb-0000-0000-0000-000000000000', pg_temp.hit('7', 'Smör'))$$, 'jobbet söker åt det andra hushållet');
select results_eq($$select chain, is_whole, (select jsonb_agg(link #>> '{product,id}' || ' ' || (link ->> 'isReviewed') order by link #>> '{product,id}') from jsonb_array_elements(links) as link) from public.stores_to_price() order by chain$$,
  $$values ('citygross', true, '["10 false", "3 true"]'::jsonb), ('coop', false, null), ('ica', true, '["1 true", "7 false"]'), ('lidl', false, null)$$, 'BR-6-F det appen har kopplat slås upp vid nästa hämtning');
select lives_ok($$select public.save_store_prices(chain, store_id, '[{"id": "7", "name": "Smör", "amount": 500, "unit": "g", "price": 55, "wares": []}, {"id": "11", "name": "Smör Osaltat", "amount": 500, "unit": "g", "price": 40, "offerPrice": 40, "wares": ["smör"]}]', true) from public.stores_to_price()$$, 'priserna hämtas');
create function pg_temp.prices_in(chain text) returns jsonb language sql as $$
  select jsonb_path_query_array(prices, '$[*].price') from public.prices_for_list('2026-W53', array['smör']) as store where store.chain = prices_in.chain;
$$;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is(pg_temp.prices_in('ica'), '[40, 55]', 'BR-6-F listan får butikens pris utan att någon har godkänt varan');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(pg_temp.prices_in('ica'), '[]', 'BR-6-F har hushållet svarat att varan inte finns får den inget pris där, inte heller av en kampanj');
select lives_ok($$update public.store_wares set is_reviewed = true, product = null where ware = 'smör' and chain = 'lidl'$$, 'hushållet svarar i en butik med mest erbjudanden');
select is(pg_temp.prices_in('lidl'), '[40]', 'BR-6-B där gäller kampanjerna som förut');

-- What was searched before the app linked anything by itself.
reset role;
delete from public.store_wares;
insert into public.store_wares (household_id, ware, chain, store_id, hits, is_reviewed, product) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'crème fraiche', 'ica', '1', jsonb_build_array(pg_temp.hit('1', 'Creme'), 'null', pg_temp.hit('0', 'Creme Fraiche', '{"isForSale": "trasig"}'), pg_temp.hit('2', 'Creme Fraiche', '{"amount": null}'), pg_temp.hit('3', 'Creme Fraiche 34%'), pg_temp.hit('4', 'Creme Fraiche')), false, null),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'ägg', 'ica', '1', jsonb_build_array(pg_temp.hit('12', 'Äggnudlar'), pg_temp.hit('13', 'ÄGG 12-pack')), false, null),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'gurka', 'ica', '1', jsonb_build_array(pg_temp.hit('5', 'Gurkmix')), false, null),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'ost', 'ica', '1', jsonb_build_array(pg_temp.hit('6', 'Ost')), true, null),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'smör', 'coop', '5', jsonb_build_array(pg_temp.hit('7', 'Smör')), false, null),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'smör', 'ica', '1', jsonb_build_array(pg_temp.hit('8', 'Bregott', '{"gtin": "0123"}'), pg_temp.hit('9', 'Smör')), true, pg_temp.hit('8', 'Bregott', '{"gtin": "0123"}')),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'smör', 'citygross', '3', jsonb_build_array(pg_temp.hit('10', 'Smör'), pg_temp.hit('11', 'Bregott', '{"gtin": "0123"}')), false, null),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'smör', 'citygross', '3', jsonb_build_array(pg_temp.hit('10', 'Smör'), pg_temp.hit('11', 'Bregott', '{"gtin": "0123"}')), false, null);
select lives_ok('select private.link_certain_wares()', 'det som redan är sökt kopplas');
select results_eq($$select left(household_id::text, 1), ware, chain, is_reviewed, product ->> 'id' from public.store_wares order by 1, ware collate "C", chain$$,
  $$values ('a', 'crème fraiche', 'ica', false, '3'), ('a', 'gurka', 'ica', false, null), ('a', 'ost', 'ica', true, null), ('a', 'smör', 'citygross', false, '11'), ('a', 'smör', 'coop', false, null), ('a', 'smör', 'ica', true, '8'), ('a', 'ägg', 'ica', false, '13'), ('b', 'smör', 'citygross', false, '10')$$,
  'BR-6-F varor som redan är sökta kopplas med samma regel, utan att röra hushållets svar. Det hushållet har godkänt i en annan butik går före');
select throws_ok('select private.link_certain_wares()', '42501', null, 'BR-8-C en medlem kan inte koppla åt alla') from pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');

select * from finish();
rollback;
