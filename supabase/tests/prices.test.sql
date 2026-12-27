-- BR-6-B: the job's prices and campaigns, and the nightly search. BR-8-C: only households with the store can read them. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
/** The scheduled job, which has the key with full access. */
create function pg_temp.be_the_job() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role": "service_role"}', true), set_config('role', 'service_role', true);
$$;
create function pg_temp.price(id text, more jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'gtin', null, 'name', 'Smör', 'brand', 'Exempel', 'category', 'Mejeri > Smör', 'amount', 500, 'unit', 'g', 'price', 55, 'wares', '[]'::jsonb) || more;
$$;

-- Other tests may have left stores in the local database.
delete from public.stores;
delete from public.store_prices;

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
insert into public.stores (chain, store_id, name, is_whole, is_chosen) values ('ica', '1', 'ICA Exempel', true, true), ('coop', '4', 'Coop Exempel', false, false);
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true), ('lidl', '3', 'Lidl Exempel', false);

-- The nightly search, for every household and only in the chosen stores.
select pg_temp.be_the_job();
select results_eq($$select left(household_id::text, 1), ware, chain, store_id, left_to_search from public.wares_to_search(array['smör', 'ägg']) order by 1, ware collate "C", 3$$,
  $$values ('a', 'smör', 'ica', '1', 6::bigint), ('a', 'smör', 'lidl', '3', 6), ('a', 'ägg', 'ica', '1', 6), ('a', 'ägg', 'lidl', '3', 6), ('b', 'smör', 'ica', '1', 6), ('b', 'ägg', 'ica', '1', 6)$$,
  'BR-6 jobbet söker det som är kvar i alla hushålls valda butiker');
select lives_ok($$select public.save_ware_search('smör', 'ica', '1', '[{"id": "7", "gtin": "0123", "amount": 500, "unit": "g", "isForSale": true}]', 'aaaaaaaa-0000-0000-0000-000000000000')$$, 'BR-6 jobbet sparar en sökning åt ett hushåll');
select results_eq($$select left(household_id::text, 1), left_to_search from public.wares_to_search(array['smör']) order by 1$$, $$values ('a', 2::bigint), ('b', 2)$$, 'BR-6 en sökning gäller bara det egna hushållet');
select lives_ok($$select public.save_ware_search('smör', 'lidl', '3', '[]', 'aaaaaaaa-0000-0000-0000-000000000000'), public.save_ware_search('smör', 'ica', '1', '[{"id": "7", "gtin": "0123", "amount": 500, "unit": "g", "isForSale": true}, {"id": "8", "gtin": null}]', 'bbbbbbbb-0000-0000-0000-000000000000')$$, 'resten söks');
select is_empty($$select * from public.wares_to_search(array['smör'])$$, 'BR-6 när allt är sökt finns inget kvar');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select lives_ok($$update public.stores set is_chosen = true where chain = 'coop'$$, 'en ny butik väljs');
select pg_temp.be_the_job();
select results_eq($$select chain from public.wares_to_search(array['smör'])$$, $$values ('coop')$$, 'BR-6 väljs en ny butik börjar det igen');

-- What to look up. A member can write anything here, and it must not stop the job for the others.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product) values ('trasig', 'coop', '4', '[null]', true, 'null');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
update public.store_wares set is_reviewed = true, product = '{"id": "7", "gtin": "0123", "amount": 500, "unit": "g", "isForSale": true}' where chain = 'ica';
select throws_ok($$select public.save_ware_search('ost', 'ica', '1', '[]', 'bbbbbbbb-0000-0000-0000-000000000000')$$, '42501', null, 'BR-8-C en medlem kan inte spara en sökning åt ett annat hushåll');
select pg_temp.be_the_job();
select results_eq($$select chain, store_id, jsonb_path_query_array(links, '$[*].product.id') from public.stores_to_price() order by chain$$,
  $$values ('coop', '4', '[]'::jsonb), ('ica', '1', '["7"]'), ('lidl', '3', '[]')$$, 'BR-6-B varje butik hämtas en gång, även om två hushåll har den, och bara godkända varor slås upp');

-- Saving.
select lives_ok($$select public.save_store_prices('ica', '1', jsonb_build_array(
  pg_temp.price('7', '{"gtin": "0123", "memberPrice": 45, "multiPrice": 40, "multiCount": 2, "memberMultiPrice": 35, "memberMultiCount": 3}'),
  pg_temp.price('9', '{"wares": ["smör"], "offerPrice": 39.5, "normalPrice": 60, "offerLabel": "Veckans vara"}')), true)$$, 'BR-6-B jobbet sparar en butiks priser');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq($$select product_id, gtin, price, member_price, multi_price, multi_count, member_multi_price, member_multi_count, offer_price, normal_price, offer_label, offer_ends_on, wares from public.store_prices order by product_id$$,
  $$values ('7', '0123', 55::numeric, 45::numeric, 40::numeric, 2, 35::numeric, 3, null::numeric, null::numeric, null, null::date, '{}'::text[]), ('9', null, 55, null, null, null, null, null, 39.5, 60, 'Veckans vara', null, '{smör}')$$,
  'BR-6-B pris, kortpris, flerköp, ordinarie pris, kampanjtext och slutdatum sparas var för sig');
select results_eq($$select chain, prices_fetched_at is not null from public.stores order by chain$$, $$values ('ica', true), ('lidl', false)$$, 'BR-6-B appen kan visa när varje butiks priser hämtades');
select throws_ok(query, '42501', null, 'BR-8-C en medlem kan inte: ' || query) from unnest(array[
  $$update public.stores set prices_fetched_at = now()$$, $$insert into public.store_prices (chain, store_id, product_id, name) values ('ica', '1', 'x', 'x')$$,
  $$update public.store_prices set price = 1$$, 'delete from public.store_prices', $$select public.save_store_prices('ica', '1', '[]', true)$$,
  'select * from public.stores_to_price()', 'select public.claim_primat_prices()', 'select public.release_primat_prices(0)']) as query;
select throws_ok('select * from public.recipe_ingredients, private.primat', '42501', null, 'BR-6 räkningen går inte att läsa');

-- Two households. Both have ica 1, only Bo has coop 4.
select pg_temp.be_the_job();
select lives_ok($$select public.save_store_prices('coop', '4', jsonb_build_array(pg_temp.price('5')), true)$$, 'BR-6-B nästa butik');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select distinct chain from public.store_prices', $$values ('ica')$$, 'BR-8-C ett hushåll läser inga priser från en butik som bara det andra har');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select results_eq('select chain, count(*) from public.store_prices group by chain order by chain', $$values ('coop', 1::bigint), ('ica', 2)$$, 'BR-6 en butik som båda har hämtas en gång och läses av båda');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.store_prices', 'BR-8-C ett konto utan hushåll ser inga priser');
select throws_ok(query, '42501', null, 'BR-8-C ett konto utan hushåll kan inte: ' || query) from unnest(array[
  $$select public.save_store_prices('ica', '1', '[]', true)$$, 'select * from public.stores_to_price()', 'select public.claim_primat_prices()', 'select public.release_primat_prices(0)']) as query;
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query) from unnest(array[
  'select * from public.store_prices', $$select public.save_store_prices('ica', '1', '[]', true)$$, 'select * from public.stores_to_price()', 'select public.claim_primat_prices()', 'select public.release_primat_prices(0)']) as query;

-- How long a price is used.
reset role;
update public.store_prices set fetched_at = now() - interval '3 days 23 hours';
update public.store_prices set offer_ends_on = (now() at time zone 'Europe/Stockholm')::date where product_id = '7';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select set_eq('select product_id from public.store_prices', array['5', '7', '9'], 'BR-6-B priserna gäller i fyra dagar, och en kampanj gäller hela sin sista dag');
reset role;
update public.store_prices set fetched_at = now() - interval '4 days 4 hours';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select results_eq('select product_id from public.store_prices order by product_id', $$values ('5'), ('7')$$, 'BR-6-B utan slutdatum slutar en kampanj gälla efter fyra dagar, men ett vanligt pris räcker till måndagens hämtning');
reset role;
update public.store_prices set fetched_at = now() - interval '5 days 1 hour';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select results_eq('select product_id from public.store_prices', $$values ('7')$$, 'BR-6-C ett vanligt pris slutar gälla efter fem dagar');
reset role;
update public.store_prices set fetched_at = now(), offer_ends_on = (now() at time zone 'Europe/Stockholm')::date - 1 where product_id = '7';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select product_id from public.store_prices', 'BR-6-B en kampanj som har tagit slut gäller inte, även om den är nyss hämtad');
select pg_temp.be_the_job();
select lives_ok($$select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('7')), true)$$, 'nästa hämtning');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select results_eq('select product_id from public.store_prices', $$values ('7')$$, 'BR-6-B en kampanj som inte är kvar vid nästa hämtning slutar gälla');

-- When the campaigns could not be fetched.
reset role;
delete from public.store_prices;
select pg_temp.be_the_job();
select lives_ok($$select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('7'), pg_temp.price('9', '{"offerPrice": 40, "wares": ["smör"]}')), true)$$, 'en hel hämtning');
reset role;
update public.stores set prices_fetched_at = '2026-12-01';
select pg_temp.be_the_job();
select lives_ok($$select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('7', '{"price": 50}')), false)$$, 'och en utan kampanjer');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select results_eq('select product_id, price from public.store_prices order by product_id', $$values ('7', 50::numeric), ('9', 55)$$, 'BR-10-B går kampanjerna inte att hämta är de förra kvar');
select results_eq($$select prices_fetched_at from public.stores where chain = 'ica'$$, array['2026-12-01'::timestamptz], 'BR-10-B då är butiken inte färdig, och går först nästa gång');

-- The store that was fetched longest ago goes first, so that the same store is not always left without rows.
reset role;
update public.stores set prices_fetched_at = case chain when 'ica' then now() - interval '7 days' when 'coop' then now() end;
select pg_temp.be_the_job();
select results_eq('select chain from public.stores_to_price()', $$values ('lidl'), ('ica'), ('coop')$$, 'BR-10-B den butik som väntat längst går först');

-- The extra days, for the stores that did not get their campaigns on Monday or Thursday.
reset role;
select results_eq($$select private.round_start(day) from unnest(array['2026-12-28', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-03']::date[]) as day$$,
  $$values ('2026-12-28'::date), ('2026-12-28'), ('2026-12-31'), ('2026-12-31'), ('2026-12-31')$$, 'BR-6-B en omgång börjar måndag och torsdag');
update public.stores set prices_fetched_at = case chain when 'ica' then '2026-12-28T00:00Z'::timestamptz end;
select is_empty($$select from private.stores_waiting('2026-12-30')$$, 'BR-6-B en butik som är hämtad i omgången väntar inte, och inte heller en där kedjan inte har något kopplat');
select results_eq($$select chain, store_id from private.stores_waiting('2026-12-31')$$, $$values ('ica', '1')$$, 'BR-6-B i nästa omgång väntar den igen');
select results_eq($$select private.prices_go_first(day, null) from unnest(array['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31']::date[]) as day$$, array[true, false, false, true], 'BR-6 är alla butiker färdiga får sökningen raderna de extra dagarna');
update public.stores set prices_fetched_at = '2026-12-27T23:59Z' where chain = 'ica';
select results_eq($$select private.prices_go_first(day, fetched_on) from (values ('2026-12-29'::date, null::date), ('2026-12-29', '2026-12-29'), ('2026-12-30', null), ('2027-01-01', null), ('2027-01-02', null), ('2027-01-03', null)) as given (day, fetched_on)$$,
  array[true, false, true, true, false, false], 'BR-6 väntar en butik går priserna först tisdag, onsdag och fredag, men aldrig på helgen');
insert into public.stores (household_id, chain, store_id, name, is_whole) values ('aaaaaaaa-0000-0000-0000-000000000000', 'ica', '2', 'ICA Exempel 2', true);
select results_eq($$select store_id from private.stores_waiting('2026-12-29') order by 1$$, $$values ('1'), ('2')$$, 'BR-6-B en ny butik väntar om kedjan har något kopplat');
delete from public.stores where store_id = '2';
update public.stores set prices_fetched_at = case chain when 'ica' then now() end;
select pg_temp.be_the_job();
select results_eq('select chain, is_waiting from public.stores_to_price() order by chain', $$values ('coop', false), ('ica', false), ('lidl', false)$$, 'BR-6-B jobbet får veta vilka butiker som väntar');
reset role;
update public.stores set prices_fetched_at = now() - interval '7 days' where chain = 'ica';
select pg_temp.be_the_job();
select results_eq('select chain from public.stores_to_price() where is_waiting', $$values ('ica')$$, 'BR-6-B och en butik som inte är hämtad i omgången väntar');
select results_eq($$select links #>> '{0,product,category}' from public.stores_to_price() where chain = 'ica'$$, array[null::text], 'har varan ingen hylla sparad får jobbet ingen');
select lives_ok($$select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('7', '{"gtin": "0123"}')), false)$$, 'men efter en uppslagning');
select results_eq($$select links #>> '{0,product,category}' from public.stores_to_price() where chain = 'ica'$$, array['Mejeri > Smör'], 'BR-6-B får jobbet hyllan från förra hämtningen');

-- The rows of a day.
reset role;
select results_eq($$select private.prices_go_first(day, fetched_on) from (values
    ('2026-12-28'::date, '2026-12-24'::date), ('2026-12-31', null), ('2026-12-28', '2026-12-28')) as given (day, fetched_on)$$,
  array[true, true, false], 'BR-6 måndag och torsdag går priserna före sökningen, tills de är hämtade');
update private.primat set day = (now() at time zone 'utc')::date, rows = 300, busy_until = null, refused_status = null, prices_on = null;
select pg_temp.be_the_job();
select is(public.claim_primat_prices(), '{"status": "free", "rows": 1600}', 'BR-6 jobbet får det som är kvar av 1 900 rader');
select is(public.claim_primat_prices(), '{"status": "busy"}', 'BR-6 bara ett besök i taget');
select is(public.claim_primat(0), 'busy', 'BR-6 bara ett besök i taget, även för sökningen');
reset role;
select results_eq('select rows, prices_on = day from private.primat', $$values (1900, true)$$, 'BR-6 bryts jobbet räknas alla rader som använda');
select pg_temp.be_the_job();
select lives_ok('select public.release_primat_prices(700)', 'BR-6 jobbet lämnar tillbaka det som inte behövdes');
select is(public.claim_primat(300), 'free', 'BR-6 sökningen får använda det som är kvar till 1 500 rader, tillsammans med priserna');
select lives_ok('select public.release_primat()', 'BR-6 jobbet avslutar sökningen');
select is(public.claim_primat(1), 'usedUp', 'BR-6 efter 1 500 rader söks inget mer');
select is(public.claim_primat_prices(), '{"status": "free", "rows": 400}', 'BR-6 priserna får gå över sökningens gräns');
select lives_ok('select public.release_primat_prices(0)', 'BR-6 alla rader är använda');
select is(public.claim_primat_prices(), '{"status": "usedUp"}', 'BR-6 då hämtas inget mer den dagen');
reset role;
update private.primat set day = day - 1;
select pg_temp.be_the_job();
select is(public.claim_primat_prices() ->> 'rows', '1900', 'BR-6 nästa dag börjar räkningen om');
select lives_ok('select public.release_primat_prices(1900, 429)', 'BR-10-B Primat kan säga nej');
select is(public.claim_primat_prices(), '{"status": "refused"}', 'BR-10-B efter ett nekande görs inget nytt försök');
select is(public.claim_primat(0), 'refused', 'BR-10-B det gäller även sökningen');

select * from finish();
rollback;
