-- BR-18-B: the phones that get a notice about offers, and what they have already been told. BR-8-C: nobody else sees them. Everything here is rolled back.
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
create function pg_temp.save_phone(name text, host text default 'https://fcm.googleapis.com/') returns boolean language sql as $$
  select public.save_my_notice_choices(true, false);
  select public.save_my_phone(host || name, repeat('p', 87), repeat('a', 22));
$$;
create function pg_temp.price(id text, more jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'name', 'Kaffe ' || id, 'amount', 450, 'unit', 'g', 'price', 60, 'offerPrice', 49, 'wares', '[]'::jsonb, 'shelfWares', '["kaffe"]'::jsonb) || more;
$$;
/** The phone, and each campaign as "id told". */
create function pg_temp.to_tell() returns table (phone text, offers text[]) language sql as $$
  select split_part(endpoint, '/', 4), array(select (offer ->> 'id') || ' ' || (offer ->> 'isTold') from jsonb_path_query(stores, '$[*].offers[*]') as offer) from public.phones_to_tell() order by 1;
$$;

-- Other tests may have left these in the local database.
delete from public.stores;
delete from public.store_prices;
delete from public.phones;

-- Anna and Ali live in household a, Bo in household b, and Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'ali@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id, has_store_prices) values
  ('aaaaaaaa-0000-0000-0000-000000000000', true),
  ('bbbbbbbb-0000-0000-0000-000000000000', true);
insert into public.members (household_id, user_id, age_group, portion_factor, is_owner) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1, true),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a2', 'adult', 1, false),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1, true);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true);
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.stores (chain, store_id, name, is_whole, has_card) values ('ica', '1', 'ICA Exempel', true, true);
insert into public.watched_wares (ware) values ('kaffe');

select pg_temp.be_the_job();
select is_empty('select * from public.phones_to_tell()', 'BR-18-B notiser är avstängda från början');

-- Each person turns it on for the own phone.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select ok(pg_temp.save_phone('anna'), 'BR-18-B en medlem slår på notiser för sin mobil');
select ok(pg_temp.save_phone('anna'), 'BR-18-B en gång till ändrar inget');
select throws_ok(format('select pg_temp.save_phone(%L, %L)', 'x', host), '23514', null, 'jobbet skickar aldrig till ' || host)
  from unnest(array['http://fcm.googleapis.com/', 'https://exempel.se/', 'https://127.0.0.1/', 'https://fcm.googleapis.com.exempel.se/', 'https://fcm.googleapis.com@exempel.se/', 'https://fcm.googleapis.com:8080/', 'https://exempel.se/fcm.googleapis.com/']) as host;
select ok(pg_temp.save_phone('x', host), 'webbläsaren kan ha ' || host)
  from unnest(array['https://updates.push.services.mozilla.com/', 'https://web.push.apple.com/', 'https://db5p.notify.windows.com/', 'https://wns2-by3p.notify.windows.com/']) as host;
select lives_ok($$delete from public.phones where endpoint not like '%anna'$$, 'BR-18-B det går att slå av');
select throws_ok($$insert into public.phones (endpoint, member_id, p256dh, auth) select 'https://fcm.googleapis.com/y', id, repeat('p', 87), repeat('a', 22) from public.members where user_id = auth.uid()$$, '42501', null, 'bara funktionen lägger till');

-- Not even others in the household see the phone.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select is_empty('select * from public.phones', 'BR-18-B den andra i hushållet ser inte mobilen');
select ok(pg_temp.save_phone('ali'), 'BR-18-B var och en slår på för sig');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.phones', 'BR-8-C ett annat hushåll får noll rader');
select lives_ok('delete from public.phones', 'BR-8-C ta bort utan villkor är tillåtet');
select ok(pg_temp.save_phone('bo'), 'BR-8-C det andra hushållet har sina egna');

-- What the job gets.
select pg_temp.be_the_job();
select throws_ok('select * from public.phones', '42501', null, 'jobbet läser bara genom sin funktion');
select lives_ok($$select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('1', '{"offerEndsOn": "2999-01-01"}'), pg_temp.price('2'), pg_temp.price('3', '{"offerPrice": null}')), true)$$, 'jobbet sparar priserna');
select results_eq('select * from pg_temp.to_tell()', $$values ('ali', array['1 false', '2 false']), ('anna', array['1 false', '2 false']), ('bo', array[]::text[])$$, 'BR-18-B varje mobil får det egna hushållets kampanjer');
select results_eq($$select stores -> 0 ->> 'chain', stores -> 0 ->> 'name', stores -> 0 ->> 'hasCard', p256dh, auth from public.phones_to_tell() where endpoint like '%anna'$$, $$values ('ica', 'ICA Exempel', 'true', repeat('p', 87), repeat('a', 22))$$, 'BR-18-B butik, kort och mobilens nycklar följer med');

select lives_ok($$select public.save_told('https://fcm.googleapis.com/anna')$$, 'jobbet sparar vad personen har fått veta');
select results_eq('select * from pg_temp.to_tell()', $$values ('ali', array['1 false', '2 false']), ('anna', array['1 true', '2 true']), ('bo', array[]::text[])$$, 'BR-18-B det gäller bara den personen');
select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('1', '{"offerEndsOn": "2999-01-01"}'), pg_temp.price('2'), pg_temp.price('4')), true);
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array['1 true', '2 true', '4 false'])$$, 'BR-18-B samma kampanj är inte ny vid nästa hämtning, men en annan är det');
select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('1', '{"offerEndsOn": "2999-01-08"}')), true);
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array['1 false'])$$, 'BR-18-B en ny kampanj på samma vara är ny');

-- The store gives the end later.
select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('5')), true);
select public.save_told('https://fcm.googleapis.com/anna');
select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('5', '{"offerEndsOn": "2999-01-01"}')), true);
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array['5 true'])$$, 'BR-18-B en kampanj som får ett slutdatum är samma');

-- A campaign without an end that is away for one fetch, and one that comes back much later.
select public.save_told('https://fcm.googleapis.com/anna');
select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('2')), true);
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array['2 true'])$$, 'BR-18-B en kampanj som saknades en gång är samma');
reset role;
update private.told_offers set told_at = now() - interval '9 days';
select pg_temp.be_the_job();
select public.save_store_prices('ica', '1', '[]', true);
select public.save_told('https://fcm.googleapis.com/anna');
select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('2')), true);
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array['2 false'])$$, 'BR-18-B en som kommer tillbaka långt senare är ny');
select public.save_told('https://fcm.googleapis.com/anna');
reset role;
update private.told_offers set told_at = now() - interval '9 days';
select pg_temp.be_the_job();
select public.save_told('https://fcm.googleapis.com/anna');
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array['2 true'])$$, 'BR-18-B en som har varit där hela tiden är samma, hur länge den än varar');

reset role;
update public.store_prices set fetched_at = now() - interval '4 days 1 hour';
select pg_temp.be_the_job();
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array[]::text[])$$, 'BR-18-B en kampanj som har gått ut skickas inte');

-- The phone gets a new address, and the person is the same.
select public.save_store_prices('ica', '1', jsonb_build_array(pg_temp.price('2'), pg_temp.price('6')), true);
select public.save_told('https://fcm.googleapis.com/anna');
select public.remove_phone('https://fcm.googleapis.com/anna');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select pg_temp.save_phone('anna');
select pg_temp.be_the_job();
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array['2 true', '6 true'])$$, 'BR-18-E samma kampanj är inte ny när mobilen har bytt adress');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select pg_temp.save_phone('anna2');
select pg_temp.be_the_job();
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna2'$$, $$values (array['2 true', '6 true'])$$, 'BR-18-B och inte på personens andra mobil');
select public.remove_phone('https://fcm.googleapis.com/anna2');
select public.remove_phone('https://fcm.googleapis.com/anna');
reset role;
update private.told_offers set told_at = now() - interval '9 days';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select pg_temp.save_phone('anna');
select pg_temp.be_the_job();
select results_eq($$select offers from pg_temp.to_tell() where phone = 'anna'$$, $$values (array['2 false', '6 false'])$$, 'BR-18-B efter mer än en vecka utan notiser är den ny');

-- The phone has lost its address, and the app has not been opened since.
select public.remove_phone('https://fcm.googleapis.com/ali');
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq($$select wants_offers, wants_list from public.members where user_id = auth.uid()$$, $$values (true, false)$$, 'BR-18-E valet finns kvar när mobilen har tappat sin adress');
select ok(public.save_my_phone('https://fcm.googleapis.com/ali', repeat('p', 87), repeat('a', 22)), 'BR-18-E appen anmäler mobilen igen');
select pg_temp.be_the_job();
select results_eq('select phone from pg_temp.to_tell()', array['ali', 'anna', 'bo'], 'BR-18-E och då får den notiser igen utan ett nytt val');

-- The phone is handed over, or no longer answers.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select ok(pg_temp.save_phone('anna'), 'BR-18-B en annan person tar över mobilen');
select set_eq('select endpoint from public.phones', array['https://fcm.googleapis.com/anna', 'https://fcm.googleapis.com/bo'], 'BR-18-B då är den bara den personens');
reset role;
select is_empty($$select * from private.told_offers join public.members on id = member_id where user_id = '00000000-0000-0000-0000-00000000000b'$$, 'BR-18-B och den har inte fått veta något än');
select pg_temp.be_the_job();
select lives_ok($$select public.remove_phone('https://fcm.googleapis.com/anna')$$, 'jobbet tar bort en mobil som inte svarar');
select results_eq('select phone from pg_temp.to_tell()', array['ali', 'bo'], 'BR-18-B de andra är kvar');

-- Whoever leaves gets no more notices.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select is(public.leave_household(false), 'left', 'Ali lämnar hushållet');
select pg_temp.be_the_job();
select results_eq('select phone from pg_temp.to_tell()', array['bo'], 'BR-18-B den som har lämnat hushållet får inga fler');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is(pg_temp.save_phone('bo'), null, 'BR-8-C ett konto utan hushåll kan inte slå på, och tar inte någon annans mobil');
select is(public.save_my_notice_choices(true, true), null, 'BR-8-C och inte spara något val');
select is_empty('select * from public.phones', 'BR-8-C ett konto utan hushåll ser inga mobiler');
select throws_ok(query, '42501', null, 'BR-8-C bara jobbet kan: ' || query)
  from unnest(array['select * from public.phones_to_tell()', $$select public.save_told('x')$$, $$select public.remove_phone('x')$$, 'select * from private.told_offers', $$select * from private.offers_watched_by('aaaaaaaa-0000-0000-0000-000000000000')$$]) as query;
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query)
  from unnest(array['select * from public.phones', 'select * from public.phones_to_tell()', $$select public.save_my_phone('x', 'x', 'x')$$, $$select public.save_my_notice_choices(true, true)$$, $$select public.save_told('x')$$, $$select public.remove_phone('x')$$]) as query;
reset role;
select results_eq($$select count(*)::int from public.phones where endpoint like '%bo'$$, array[1], 'BR-8-C Bos mobil är kvar');

select * from finish();
rollback;
