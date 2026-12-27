-- BR-17: what the household has said that a barcode is. BR-8-C: it stays in the household. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.product(gtin text) returns jsonb language sql as $$
  select jsonb_build_object('id', 'x' || gtin, 'gtin', gtin);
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

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select public.known_barcodes()', $$values ('{}'::jsonb)$$, 'BR-17-A ett hushåll utan koder får en tom lista');
select lives_ok($$insert into public.barcodes (code, ware) values ('7310000000017', 'knäckebröd')$$, 'BR-17-B hushållet minns en kod');
select lives_ok($$insert into public.barcodes (code, ware) values ('7310000000017', 'havregryn')
  on conflict (household_id, code) do update set code = excluded.code, ware = excluded.ware$$, 'BR-17-B en kod som blev kopplad fel går att rätta');
select results_eq('select code, ware from public.barcodes', $$values ('7310000000017', 'havregryn')$$, 'BR-17-B en kod är en enda vara');
select throws_ok($$insert into public.barcodes (code, ware) values ('0730000000017', 'ost')$$, '23514', null, 'BR-17-A en kod sparas utan inledande nollor, så att samma kod aldrig skrivs på två sätt');
select throws_ok($$insert into public.barcodes (code, ware) values ('abc', 'ost')$$, '23514', null, 'BR-17-B en kod är siffror');
select throws_ok($$insert into public.barcodes (code, ware) values ('7310000000024', ' ')$$, '23514', null, 'BR-17-B en kod har en vara');
select throws_ok($$insert into public.barcodes (code, ware) values ('7310000000024', repeat('a', 201))$$, '23514', null, 'BR-17-B en vara är ingen uppsats');

-- What is linked under Koppla varorna.
insert into public.stores (chain, store_id, name, is_whole) values ('ica', '1', 'ICA', true), ('coop', '2', 'Coop', true);
insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product)
  select ware, chain, store_id, jsonb_build_array(pg_temp.product(gtin)), true, pg_temp.product(gtin) from (values
    ('smör', 'ica', '1', '07310000000031'), ('smör', 'coop', '2', '7310000000031'), ('matfett', 'coop', '2', '7310000000031'),
    ('ost', 'ica', '1', '7310000000017'), ('mjölk', 'ica', '1', null)) as linked (ware, chain, store_id, gtin);
insert into public.store_wares (ware, chain, store_id, hits) values ('ris', 'ica', '1', jsonb_build_array(pg_temp.product('7310000000048')));
select results_eq('select public.known_barcodes()', $$values ('{"7310000000017": ["havregryn"], "7310000000031": ["matfett", "smör"]}'::jsonb)$$,
  'BR-17-A kopplade varors koder är kända, hushållets eget svar går före, och träffar som ingen har kopplat räknas inte');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select ware from public.barcodes', $$values ('havregryn')$$, 'BR-17-B den andra i hushållet har också koden');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.barcodes', 'BR-8-C ett annat hushåll får noll rader');
select results_eq('select public.known_barcodes()', $$values ('{}'::jsonb)$$, 'BR-8-C ett annat hushåll får inga koder');
select lives_ok($$insert into public.barcodes (code, ware) values ('7310000000017', 'pasta')$$, 'BR-8-C en kod i det andra hushållet är inte upptagen');
select throws_ok($$insert into public.barcodes (household_id, code, ware) values ('aaaaaaaa-0000-0000-0000-000000000000', '7310000000055', 'ost')$$, '42501', null, 'BR-8-C det går inte att skriva åt det andra hushållet');
select throws_ok($$update public.barcodes set household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, '42501', null, 'BR-8-C en kod går inte att ge till det andra hushållet');
-- Without "where" only the rules themselves apply.
select lives_ok($$update public.barcodes set ware = 'ändrad'$$, 'BR-8-C ändra utan villkor är tillåtet');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select ware from public.barcodes', $$values ('havregryn')$$, 'BR-8-C det andra hushållets ändring rör inte koden');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.barcodes', 'BR-8-C ett konto utan hushåll ser inga koder');
select results_eq('select public.known_barcodes()', $$values ('{}'::jsonb)$$, 'BR-8-C ett konto utan hushåll får inga koder');
select throws_ok($$insert into public.barcodes (code, ware) values ('7310000000017', 'ost')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte spara en kod');
select set_config('role', 'anon', true);
select throws_ok('select * from public.barcodes', '42501', null, 'BR-8-C en utloggad kan inte läsa koder');
select throws_ok('select public.known_barcodes()', '42501', null, 'BR-8-C en utloggad kan inte fråga efter koder');

reset role;
delete from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000000';
select is_empty($$select * from public.barcodes where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, 'BR-19-C koderna försvinner med hushållet');

select * from finish();
rollback;
