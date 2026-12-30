-- BR-21-D: whoever runs the app sees whether the day's rows and calls are enough. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.be_the_job() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role": "service_role"}', true), set_config('role', 'service_role', true);
$$;

-- The local database can have households from the web tests.
delete from public.households;
update private.primat set day = '-infinity', rows = 0, busy_until = null, refused_status = null, prices_on = null;
update private.receptapi set day = '-infinity', calls = 0, refused_status = null;

-- Anna runs the app. Bo has a household of his own, and Cleo has none.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id, has_store_prices) values ('aaaaaaaa-0000-0000-0000-000000000000', true), ('bbbbbbbb-0000-0000-0000-000000000000', true);
insert into public.members (household_id, user_id, age_group, portion_factor, is_owner) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1, true),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1, true);
insert into private.app_runners (user_id) values ('00000000-0000-0000-0000-00000000000a');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.api_usage(array['smör', 'mjölk']), '{"primat": {"pricesAt": null, "priceRows": 0, "refusedStatus": null}, "receptApi": {"calls": 0, "refusedStatus": null}, "storesWaiting": 0, "searchesLeft": 0}',
  'BR-21-D allt är noll innan något har hämtats');

-- Bo's store is searched for butter, not for milk, and has no prices yet.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA Exempel', true);
insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product) values ('smör', 'ica', '1', '[{"id": "7"}]', true, '{"id": "7"}');
select is(public.claim_receptapi(12), 'off', 'källan är avstängd från början');
reset role;
update private.primat set day = (now() at time zone 'utc')::date, rows = 300;
update private.receptapi set day = (now() at time zone 'utc')::date, calls = 12;
select pg_temp.be_the_job();
select public.claim_primat_prices();
select public.release_primat_prices(100);
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq($$select usage #>> '{primat,priceRows}', (usage #>> '{primat,pricesAt}')::timestamptz = now(), usage #>> '{receptApi,calls}', usage ->> 'storesWaiting', usage ->> 'searchesLeft' from public.api_usage(array['smör', 'mjölk']) as usage$$,
  $$values ('1500', true, '12', '1', '1')$$, 'BR-21-D siffrorna gäller hela appen, och raderna bara prishämtningen');
-- Not every night has a store that waits.
select pg_temp.be_the_job();
select public.claim_primat_prices();
select public.release_primat_prices(100);
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.api_usage(array['mjölk']) #>> '{primat,priceRows}', '1500', 'BR-21-D ett besök som inte hämtade något ersätter inte den senaste hämtningen');
select unalike(public.api_usage(array['mjölk'])::text, '%ICA%', 'BR-21-C den som driver appen ser inte vilka butiker det är');

-- The next day.
reset role;
update private.primat set day = day - 1, refused_status = 429;
update private.receptapi set day = day - 1, refused_status = 401;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq($$select usage #>> '{primat,priceRows}', usage #>> '{primat,refusedStatus}', usage #>> '{receptApi,calls}', usage #>> '{receptApi,refusedStatus}' from public.api_usage(array['mjölk']) as usage$$,
  $$values ('1500', '429', '0', '401')$$, 'BR-21-D anropen börjar om nästa dag, och svarskoden visas när en källa har sagt nej');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select throws_ok('select public.api_usage(array[''mjölk''])', '42501', null, 'BR-21-D en vanlig medlem nekas');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select throws_ok('select public.api_usage(array[''mjölk''])', '42501', null, 'BR-21-D ett konto utan hushåll nekas');
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select public.api_usage(array[''mjölk''])', '42501', null, 'BR-21-D den som inte är inloggad nekas');

reset role;
select * from finish();
rollback;
