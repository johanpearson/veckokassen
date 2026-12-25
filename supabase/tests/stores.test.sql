-- BR-6: the household's stores and what each ware is called there. BR-8-C: they stay in the household. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;

-- Anna and Ali live in household a, Bo in household b, and Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'ali@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a2', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select lives_ok($$insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true)$$, 'BR-6 en butik väljs');
select lives_ok($$select public.save_ware_search('smör', 'ica', '1', '[{"id": "7", "gtin": "0123"}]')$$, 'BR-6 en sökning sparas');
select lives_ok($$update public.store_wares set is_reviewed = true, product = '{"id": "7", "gtin": "0123"}'$$, 'BR-6 en vara godkänns');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select * from public.stores', 'BR-8-C en medlem ser inte det andra hushållets butiker');
select is_empty('select * from public.store_wares', 'BR-8-C en medlem ser inte det andra hushållets kopplingar');
select lives_ok($$insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true), ('ica', '2', 'ICA Andra', false), ('lidl', '1', 'Lidl Exempel', false), ('coop', '1', 'Coop Exempel', false), ('citygross', '1', 'City Gross Exempel', true)$$,
  'BR-6 två butiker från samma kedja går att välja, och alla fyra kedjorna');
select throws_ok($$insert into public.stores (chain, store_id, name, is_whole) values ('willys', '1', 'Willys', true)$$, '23514', null, 'BR-6 en annan kedja går inte att välja');
select lives_ok($$insert into public.stores (chain, store_id, name, is_whole, is_chosen, has_card) values ('lidl', '1', 'Lidl Exempel', false, false, true)
  on conflict (household_id, chain, store_id) do update set chain = excluded.chain, store_id = excluded.store_id, name = excluded.name, is_whole = excluded.is_whole, is_chosen = excluded.is_chosen, has_card = excluded.has_card$$,
  'BR-6-D kortet och valet går att ändra');
select throws_ok($$insert into public.stores (household_id, chain, store_id, name, is_whole) values ('bbbbbbbb-0000-0000-0000-000000000000', 'ica', '3', 'ICA', true)$$,
  '42501', null, 'BR-8-C det går inte att välja butik åt det andra hushållet');
select throws_ok($$update public.stores set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, '42501', null, 'BR-8-C en butik går inte att ge till det andra hushållet');

-- What is left to search: a ware at a time, only in the chosen stores.
select results_eq($$select ware, chain, store_id, left_to_search from public.wares_to_search(array['smör', 'ägg']) limit 5$$,
  $$values ('smör', 'citygross', '1', 8::bigint), ('smör', 'coop', '1', 8), ('smör', 'ica', '1', 8), ('smör', 'ica', '2', 8), ('ägg', 'citygross', '1', 8)$$,
  'BR-6 varje vara söks i alla valda butiker innan nästa vara');
select lives_ok($$select public.save_ware_search('smör', 'ica', '1', '[{"id": "7", "gtin": "0123"}, {"id": "8", "gtin": null}]')$$, 'BR-6 en sökning sparas i samma butik som det andra hushållet har');
select results_eq($$select ware, store_id, left_to_search from public.wares_to_search(array['smör', 'ägg']) where chain = 'ica'$$,
  $$values ('smör', '2', 7::bigint), ('ägg', '1', 7), ('ägg', '2', 7)$$, 'BR-6 sökningen fortsätter där den slutade');
select results_eq($$select is_reviewed, product from public.store_wares$$, $$values (false, null::jsonb)$$, 'BR-8-C det andra hushållets godkännande gäller inte här');
select throws_ok($$update public.store_wares set is_reviewed = true, product = '{"id": "9"}'$$, '23514', null, 'BR-6 bara något som sökningen gav går att koppla');
select throws_ok($$update public.store_wares set product = '{"id": "8", "gtin": null}'$$, '23514', null, 'BR-6 en koppling är alltid granskad');
select throws_ok($$select public.save_ware_search('ost', 'ica', '1', '{}')$$, '23514', null, 'BR-6 träffarna är en lista');
select throws_ok($$select public.save_ware_search('ost', 'ica', '99', '[]')$$, '23503', null, 'BR-6 en sökning gäller en butik som hushållet har');

-- A store that never answers must not fill the queue. Here ica 2, citygross and coop have not answered for smör.
select lives_ok($$select public.save_ware_search('ägg', 'ica', '1', '[]')$$, 'BR-10-B en butik hinner före de andra');
select results_eq($$select ware, chain, store_id from public.wares_to_search(array['smör', 'ägg', 'ost']) limit 4$$,
  $$values ('smör', 'citygross', '1'), ('smör', 'coop', '1'), ('smör', 'ica', '2'), ('ost', 'ica', '1')$$, 'BR-10-B varje butik får sin del av sökningarna');

-- The same barcode is only reviewed once, also when it is found in another store later on.
select lives_ok($$update public.store_wares set is_reviewed = true, product = '{"id": "7", "gtin": "0123"}' where ware = 'smör'$$, 'BR-6 en vara godkänns');
select lives_ok($$select public.save_ware_search('smör', 'citygross', '1', '[{"id": "x", "gtin": "0999"}, {"id": "z", "gtin": "0123", "amount": 500, "unit": "g", "isForSale": false}, {"id": "y", "gtin": "0123", "amount": 500, "unit": "g", "isForSale": true}]'), public.save_ware_search('ost', 'citygross', '1', '[{"id": "y", "gtin": "0123"}]')$$, 'BR-6 en godkänd streckkod hittas i nästa butik');
select results_eq($$select ware, is_reviewed, product ->> 'id' from public.store_wares where chain = 'citygross' order by ware collate "C"$$,
  $$values ('ost', false, null), ('smör', true, 'y')$$, 'BR-6 samma streckkod kopplas av sig själv, men bara för samma vara');
-- Without a barcode nothing says that it is the same.
select lives_ok($$update public.store_wares set product = '{"id": "8", "gtin": null}' where chain = 'ica' and ware = 'smör'$$, 'BR-6 kopplingen går att ändra');
select lives_ok($$select public.save_ware_search('smör', 'coop', '1', '[{"id": "x", "gtin": null}]')$$, 'BR-6 en vara utan streckkod sparas');
select results_eq($$select is_reviewed from public.store_wares where chain = 'coop'$$, $$values (false)$$, 'BR-6 en vara utan streckkod granskas för sig');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq($$select chain, has_card, is_chosen from public.stores order by chain, store_id$$,
  $$values ('citygross', false, true), ('coop', false, true), ('ica', false, true), ('ica', false, true), ('lidl', true, false)$$, 'BR-6-D valen gäller hela hushållet');
-- Without "where" only the rules themselves apply. The last tests show that household b was left alone.
select lives_ok($$update public.stores set has_card = true$$, 'BR-8-C ändra utan villkor är tillåtet');
select lives_ok($$update public.store_wares set is_reviewed = false, product = null$$, 'BR-8-C ändra utan villkor är tillåtet');

-- The rows of a day, and one at a time.
reset role;
update private.primat set day = (now() at time zone 'utc')::date, rows = 1420, busy_until = null, refused_status = null, prices_on = (now() at time zone 'utc')::date;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.claim_primat(80), 'free', 'BR-6 rad 1 421 till 1 500 får hämtas');
select is(public.claim_primat(0), 'busy', 'BR-6 bara en fråga i taget');
select lives_ok('select public.release_primat()', 'BR-6 nästa får fråga');
select is(public.claim_primat(1), 'usedUp', 'BR-6 rad 1 501 får inte hämtas');
select is(public.claim_primat(0), 'free', 'BR-6 att leta butiker kostar inga rader');
select throws_ok('select public.claim_primat(-80)', '23514', null, 'BR-6 ingen kan ge tillbaka rader');
reset role;
update private.primat set day = day - 1, busy_until = now(), prices_on = day;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.claim_primat(80), 'free', 'BR-6 nästa dag börjar räkningen om, och en avbruten sökning spärrar inte för alltid');
select lives_ok('select public.release_primat(429)', 'BR-10-B ett nekande sparas');
select is(public.claim_primat(0), 'refused', 'BR-10-B efter ett nekande görs inget nytt försök');
select lives_ok('select public.release_primat()', 'BR-10-B nästa svar är inget nekande');
select is(public.claim_primat(0), 'refused', 'BR-10-B ett nekande går inte att ta bort från appen');
select throws_ok('select * from private.primat', '42501', null, 'BR-6 ingen medlem kan läsa eller ändra räkningen');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.stores', 'BR-8-C ett konto utan hushåll ser inga butiker');
select is_empty('select * from public.store_wares', 'BR-8-C ett konto utan hushåll ser inga kopplingar');
select is_empty($$select * from public.wares_to_search(array['smör'])$$, 'BR-8-C ett konto utan hushåll har inget att söka');
select throws_ok($$insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA', true)$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte välja butik');
select throws_ok($$select public.save_ware_search('smör', 'ica', '1', '[]')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte spara en sökning');
select throws_ok('select public.claim_primat(0)', '42501', null, 'BR-8-C ett konto utan hushåll kan inte fråga Primat');
select throws_ok('select public.release_primat(429)', '42501', null, 'BR-8-C ett konto utan hushåll kan inte stoppa frågorna');

-- Signed out.
select set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query) from unnest(array[
  'select * from public.stores', 'select * from public.store_wares', 'select public.claim_primat(0)', 'select public.release_primat(429)',
  $$select * from public.wares_to_search(array['smör'])$$, $$select public.save_ware_search('smör', 'ica', '1', '[]')$$]) as query;

-- Seen without row rules.
reset role;
select results_eq($$select has_card from public.stores where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values (false)$$, 'BR-8-C det andra hushållets butiker är orörda');
select results_eq($$select is_reviewed from public.store_wares where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values (true)$$, 'BR-8-C det andra hushållets kopplingar är orörda');

select * from finish();
rollback;
