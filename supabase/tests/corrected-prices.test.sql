-- BR-6-C: what the household has paid for a ware in a store. BR-8-C: it stays in the household. Everything here is rolled back, and all prices are made up.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.told(week text, wares text[]) returns table (store text, prices jsonb) language sql as $$
  select chain, "correctedPrices" from public.prices_for_list(told.week, told.wares);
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

-- Both households have the same store.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.stores (chain, store_id, name, is_whole) values ('lidl', 'test-1', 'Lidl Exempel', false), ('ica', 'test-4', 'ICA Exempel', true);
insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', 'lidl', 'test-1', 11);
insert into public.corrected_prices (ware, kronor) values ('smör', 12);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.stores (chain, store_id, name, is_whole) values ('lidl', 'test-1', 'Lidl Exempel', false), ('coop', 'test-2', 'Coop Exempel', false);
select is_empty('select * from public.corrected_prices', 'BR-8-C det andra hushållets priser syns inte');
select results_eq($$select * from pg_temp.told('2026-W53', array['smör'])$$, $$values ('coop', '{}'::jsonb), ('lidl', '{}')$$, 'BR-8-C listan får inte det andra hushållets priser i samma butik');

select lives_ok($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', 'lidl', 'test-1', 49.9), ('mjölk', 'lidl', 'test-1', 14)$$, 'BR-6-C ett pris sparas');
select results_eq($$select * from pg_temp.told('2026-W53', array['smör', 'ost'])$$, $$values ('coop', '{}'::jsonb), ('lidl', '{"smör": 49.90}')$$, 'BR-6-C priset gäller bara den butiken, och listan får bara de varor den frågar om');
select results_eq($$select prices from pg_temp.told('2027-W01', array['smör']) where store = 'lidl'$$, $$values ('{"smör": 49.90}'::jsonb)$$, 'BR-6-C priset gäller även kommande veckor');

select throws_ok(format($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('ost', 'lidl', 'test-1', %s)$$, kronor), '23514', null, 'BR-6-C ett orimligt belopp sparas inte: ' || kronor)
  from unnest(array['0', '-5', '0.001', '1000.01']) as kronor;
select throws_ok($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('ost', 'lidl', 'test-1', null)$$, '23502', null, 'BR-6-C ett pris utan belopp sparas inte');
select throws_ok($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', 'ica', 'test-4', 10)$$, '23503', null, 'BR-8-C det går inte att rätta i en butik som bara det andra hushållet har');
select throws_ok($$insert into public.corrected_prices (household_id, ware, chain, store_id, kronor) values ('bbbbbbbb-0000-0000-0000-000000000000', 'ost', 'lidl', 'test-1', 10)$$, '42501', null, 'BR-8-C det går inte att rätta åt det andra hushållet');
select throws_ok($$update public.corrected_prices set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, '42501', null, 'BR-8-C priset går inte att ge till det andra hushållet');

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select lives_ok($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', 'lidl', 'test-1', 52)
  on conflict (household_id, ware, chain, store_id) do update set ware = excluded.ware, chain = excluded.chain, store_id = excluded.store_id, kronor = excluded.kronor$$, 'BR-6-C den andra i hushållet kan rätta priset igen');
select results_eq('select ware, kronor from public.corrected_prices order by ware', $$values ('mjölk', 14::numeric), ('smör', 52)$$, 'BR-6-C det senaste priset gäller för hela hushållet');
-- Without "where" only the rule itself applies. The last test shows that household b was left alone.
select lives_ok('update public.corrected_prices set kronor = 53', 'BR-8-C ändra utan villkor är tillåtet');
select lives_ok('delete from public.corrected_prices', 'BR-6-C priset går att ta bort');
select is_empty('select * from public.corrected_prices', 'BR-6-C då finns inget rättat pris kvar');

-- Without a store.
select lives_ok($$insert into public.corrected_prices (ware, kronor) values ('smör', 40)$$, 'BR-6-C ett pris sparas utan butik');
select lives_ok($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', null, null, 41)
  on conflict (household_id, ware, chain, store_id) do update set ware = excluded.ware, chain = excluded.chain, store_id = excluded.store_id, kronor = excluded.kronor$$, 'BR-6-C det går att rätta igen utan butik');
select lives_ok($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', 'lidl', 'test-1', 50)$$, 'BR-6-C samma vara kan ha ett eget pris i en butik');
select results_eq('select ware, store_id, kronor from public.corrected_prices order by store_id nulls first', $$values ('smör', null, 41::numeric), ('smör', 'test-1', 50)$$, 'BR-8-C hushållet ser ett pris utan butik och ett i butiken, och inget av det andra hushållets');
select results_eq($$select * from pg_temp.told('2026-W53', array['smör'])$$, $$values ('coop', '{}'::jsonb), ('lidl', '{"smör": 50.00}')$$, 'BR-6-C priset utan butik räknas inte som butikens');
select throws_ok(format($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('ost', %L, %L, 10)$$, chain, store_id), '23514', null, 'BR-6-C en halv butik sparas inte') from (values ('lidl', null), (null, 'test-1')) as half (chain, store_id);
select throws_ok($$insert into public.corrected_prices (household_id, ware, kronor) values ('bbbbbbbb-0000-0000-0000-000000000000', 'ost', 10)$$, '42501', null, 'BR-8-C det går inte att rätta åt det andra hushållet utan butik');
select lives_ok('delete from public.corrected_prices', 'BR-6-C även priset utan butik går att ta bort');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.corrected_prices', 'BR-8-C ett konto utan hushåll ser inga priser');
select throws_ok($$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', 'lidl', 'test-1', 10)$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte rätta');

select throws_ok($$insert into public.corrected_prices (ware, kronor) values ('smör', 10)$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte rätta utan butik');

-- Signed out.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query) from unnest(array[
  'select * from public.corrected_prices', $$insert into public.corrected_prices (ware, chain, store_id, kronor) values ('smör', 'lidl', 'test-1', 10)$$, 'delete from public.corrected_prices']) as query;

-- Seen without row rules.
reset role;
select results_eq($$select ware, kronor from public.corrected_prices where household_id = 'bbbbbbbb-0000-0000-0000-000000000000' order by kronor$$, $$values ('smör', 11::numeric), ('smör', 12)$$, 'BR-8-C det andra hushållets priser är orörda');
delete from public.households where id = 'bbbbbbbb-0000-0000-0000-000000000000';
select is_empty($$select * from public.corrected_prices where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, 'BR-19-C priserna försvinner med hushållet');

select * from finish();
rollback;
