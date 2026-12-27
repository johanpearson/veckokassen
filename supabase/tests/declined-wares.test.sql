-- BR-18-D: what the household does not want to be asked about again. BR-8-C: it stays in the household. Everything here is rolled back.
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

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select lives_ok($$insert into public.declined_wares (ware) values ('mjölk'), ('gul lök')$$, 'BR-18-D hushållet säger nej till varor');
select lives_ok($$insert into public.declined_wares (ware) values ('mjölk') on conflict do nothing$$, 'BR-18-D två nej till samma vara är ett');
select throws_ok($$insert into public.declined_wares (ware) values (' ')$$, '23514', null, 'ett nej har en vara');
select throws_ok($$insert into public.declined_wares (ware) values (repeat('a', 201))$$, '23514', null, 'en vara är ingen uppsats');
select throws_ok($$insert into public.declined_wares (household_id, ware) values ('bbbbbbbb-0000-0000-0000-000000000000', 'ost')$$, '42501', null, 'BR-8-C ingen säger nej åt ett annat hushåll');
select throws_ok($$update public.declined_wares set ware = 'te'$$, '42501', null, 'ett nej byter inte vara');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select ware from public.declined_wares order by ware', array['gul lök', 'mjölk'], 'BR-18-D nejet gäller hela hushållet');
delete from public.declined_wares where ware = 'gul lök';
select results_eq('select ware from public.declined_wares', array['mjölk'], 'BR-18-D ett nej går att ångra');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.declined_wares', 'BR-8-C ett annat hushåll får noll rader');
delete from public.declined_wares;

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.declined_wares', 'BR-8-C ett konto utan hushåll ser inget');
select throws_ok($$insert into public.declined_wares (ware) values ('ost')$$, '42501', null, 'BR-8-C ett konto utan hushåll skriver inget');

select set_config('role', 'anon', true);
select throws_ok('select * from public.declined_wares', '42501', null, 'BR-8-C utan konto går inget att läsa');
select throws_ok($$insert into public.declined_wares (ware) values ('ost')$$, '42501', null, 'BR-8-C utan konto går inget att skriva');

reset role;
select results_eq($$select ware from public.declined_wares where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, array['mjölk'], 'BR-8-C ett annat hushåll tar inte bort nejet');
delete from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000000';
select is_empty($$select * from public.declined_wares where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, 'BR-19-C nejen försvinner med hushållet');

select * from finish();
rollback;
