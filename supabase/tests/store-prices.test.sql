-- BR-21-B: whoever runs the app turns the stores' prices on and off for each household. Everything here is rolled back.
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
/** Who was told what since the last time. */
create function pg_temp.told() returns table (who text, event text) language sql security definer as $$
  with sent as (delete from realtime.messages where topic like '00000000-0000-0000-0000-0000000000%' returning *)
  select distinct right(topic, 2), event from sent where private order by 1, 2;
$$;

-- The local database can have households from the web tests.
delete from public.households;
delete from public.store_prices;
update private.primat set day = '-infinity', rows = 0, busy_until = null, refused_status = null, prices_on = (now() at time zone 'utc')::date;

-- Anna runs the app from household a, which has the prices. Bo and Bea live in household b, which is new. Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'bea@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id, name, has_store_prices) values ('aaaaaaaa-0000-0000-0000-000000000000', 'Familjen Al', true);
insert into public.households (id, name) values ('bbbbbbbb-0000-0000-0000-000000000000', 'Familjen Bo');
insert into public.members (household_id, user_id, age_group, portion_factor, is_owner) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1, true),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1, true),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000b2', 'adult', 1, false);
insert into private.app_runners (user_id) values ('00000000-0000-0000-0000-00000000000a');

-- Both have ica 1, only Bo has lidl 2. The app does not ask for stores without the prices, but anyone can call the database.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true);
insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product) values ('smör', 'ica', '1', '[{"id": "7"}]', true, '{"id": "7"}');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true), ('lidl', '2', 'Lidl Exempel', false);
insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product) values ('ost', 'ica', '1', '[{"id": "8"}]', true, '{"id": "8"}'), ('ost', 'lidl', '2', '[{"id": "9"}]', true, '{"id": "9"}');
insert into public.watched_wares (ware) values ('smör');
insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', 'ica', '1', 52);
select public.save_my_notice_choices(true, false);
select is(public.save_my_phone('https://fcm.googleapis.com/fcm/send/bo', repeat('p', 87), repeat('a', 22)), true, 'Bo har notiser');

select pg_temp.be_the_job();
select results_eq($$select left(household_id::text, 1), chain from public.wares_to_search(array['mjölk'])$$, $$values ('a', 'ica')$$, 'BR-21-B avstängt söks inga varor för hushållet');
select results_eq($$select chain, store_id, jsonb_path_query_array(links, '$[*].ware') from public.stores_to_price()$$, $$values ('ica', '1', '["smör"]'::jsonb)$$,
  'BR-21-B avstängt hämtas inga priser för hushållets butiker, och inte hushållets varor i en butik som ett annat hushåll har');
select public.save_store_prices('ica', '1', '[{"id": "7", "name": "Smör", "amount": 500, "unit": "g", "price": 60, "offerPrice": 45, "wares": ["smör"]}]', true);
select results_eq($$select left(p.endpoint, 11), jsonb_path_query_array(p.stores, '$[*].offers[*]') from public.phones_to_tell() as p$$, $$values ('https://fcm', '[]'::jsonb)$$, 'BR-21-B avstängt skickas inga notiser om butikernas priser');
reset role;
select results_eq($$select chain from private.stores_waiting('2027-01-11')$$, $$values ('ica')$$, 'BR-21-B sökningarna väntar inte på butiker som bara avstängda hushåll har');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.store_prices', 'BR-21-B avstängt läser hushållet inga hämtade priser ens med direkta anrop');
select is_empty($$select * from public.watched_offers() where offers <> '[]'$$, 'BR-21-B avstängt läser hushållet inga kampanjer');
select results_eq($$select chain, prices, "correctedPrices" from public.prices_for_list('2027-W02', array['smör'], true)$$, $$values ('ica', '[]'::jsonb, '{"smör": 52.00}'::jsonb), ('lidl', '[]', '{}')$$,
  'BR-21-B avstängt har listan bara hushållets egna rättade priser');
select is_empty($$select * from public.wares_to_search(array['mjölk'])$$, 'BR-21-B avstängt finns inget att söka');
select is(public.claim_primat(0), 'off', 'BR-21-B avstängt får hushållet inte leta butiker hos Primat');
select is(public.claim_primat(8), 'off', 'BR-21-B avstängt får hushållet inte söka varor hos Primat');
select results_eq('select has_store_prices from public.households', $$values (false)$$, 'BR-21-B hushållet ser att det bara har uppskattade priser');
select throws_ok(query, '42501', null, 'BR-21-B ett hushåll kan inte slå på det själv: ' || query) from unnest(array[
  'update public.households set has_store_prices = true', $$select public.set_store_prices('bbbbbbbb-0000-0000-0000-000000000000', true)$$]) as query;

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select isnt_empty('select * from public.store_prices', 'BR-21-B hushållet som har det på läser priserna');
select results_eq('select name, people, "hasStorePrices" from public.households_in_app()', $$values ('Familjen Al', 1, true), ('Familjen Bo', 2, false)$$, 'BR-21-B, BR-21-C den som driver appen ser vilka som har butikernas priser');
select is_empty($$select * from public.stores where chain = 'lidl'$$, 'BR-21-C den som driver appen ser inte de andra hushållens butiker');
-- What Bo has done above.
select from pg_temp.told();
select is(public.set_store_prices('bbbbbbbb-0000-0000-0000-000000000000', true), true, 'BR-21-B den som driver appen slår på');
select results_eq('select * from pg_temp.told()', $$values ('0b', 'has_store_prices'), ('b2', 'has_store_prices')$$, 'BR-21-B hushållets mobiler får veta det');
select is(public.set_store_prices('dddddddd-0000-0000-0000-000000000000', true), false, 'BR-21-B ett hushåll som inte finns längre går inte att ändra');
select throws_ok($$select public.set_store_prices('bbbbbbbb-0000-0000-0000-000000000000', null)$$, '23502', null, 'BR-21-B det måste vara på eller av');

select pg_temp.be_the_job();
select results_eq($$select chain, store_id, jsonb_path_query_array(links, '$[*].ware') from public.stores_to_price() order by chain$$, $$values ('ica', '1', '["ost", "smör"]'::jsonb), ('lidl', '2', '["ost"]')$$, 'BR-21-B påslaget är butikerna med i nästa hämtning');
select public.save_store_prices('lidl', '2', '[{"id": "9", "name": "Ost", "amount": 500, "unit": "g", "price": 60, "wares": []}]', true);
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select results_eq('select chain from public.store_prices order by chain', $$values ('ica'), ('lidl')$$, 'BR-21-B påslaget läser hushållet priserna efter hämtningen');
select isnt_empty($$select * from public.watched_offers() where offers <> '[]'$$, 'BR-21-B påslaget syns kampanjerna');
select is(public.claim_primat(0), 'free', 'BR-21-B påslaget går det att leta butiker');
select lives_ok('select public.release_primat()', 'besöket är klart');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.set_store_prices('bbbbbbbb-0000-0000-0000-000000000000', false), true, 'BR-21-B den som driver appen slår av');
select results_eq('select * from pg_temp.told()', $$values ('0b', 'has_store_prices'), ('b2', 'has_store_prices')$$, 'BR-21-B mobilerna får veta även det');
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000b2');
select is_empty('select * from public.store_prices', 'BR-21-B avslaget försvinner priserna direkt för alla i hushållet');
select results_eq('select ware, kronor from public.corrected_prices', $$values ('smör', 52::numeric)$$, 'BR-21-B hushållets egna priser är kvar');
select throws_ok($$select public.set_store_prices('bbbbbbbb-0000-0000-0000-000000000000', true)$$, '42501', null, 'BR-21-B en vanlig medlem kan inte slå på det');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select has_store_prices from public.households', 'BR-8-C ett konto utan hushåll ser inget val');
select throws_ok($$select public.set_store_prices('bbbbbbbb-0000-0000-0000-000000000000', true)$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte slå på det');
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok($$select public.set_store_prices('bbbbbbbb-0000-0000-0000-000000000000', true)$$, '42501', null, 'BR-21-B en utloggad kan inte slå på det');

select * from finish();
rollback;
