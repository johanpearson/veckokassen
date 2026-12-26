-- BR-19-A and BR-14-D: a name that the household sees, and where the app opens. Only the person can change their own.
-- Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create temp table codes (invite jsonb);
grant all on codes to authenticated;

-- Anna and Adam live in household a, Bo in household b, and Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000aa', 'adam@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000aa', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.save_my_name('  Anna '), true, 'BR-19-A en medlem sparar sitt namn');
select is(public.save_my_start_tab('list'), true, 'BR-14-D en medlem väljer att appen öppnas på Lista');
select throws_ok($$update public.members set name = 'Någon'$$, '42501', null, 'BR-19-A ingen kan ändra namn vid sidan av funktionen');
select throws_ok($$update public.members set start_tab = 'home'$$, '42501', null, 'BR-14-D ingen kan ändra startflik vid sidan av funktionen');
select throws_ok($$insert into public.members (household_id, age_group, portion_factor, name)
  values ('aaaaaaaa-0000-0000-0000-000000000000', 'child_1_3', 0.4, 'Någon')$$, '42501', null, 'BR-19-A ingen kan namnge någon annan');
select throws_ok($$select public.save_my_name(repeat('a', 41))$$, '23514', null, 'BR-19-A ett namn har högst 40 tecken');

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000aa');
select results_eq('select user_id, name, start_tab from public.members order by user_id',
  $$values ('00000000-0000-0000-0000-00000000000a'::uuid, 'Anna', 'list'::public.start_tab), ('00000000-0000-0000-0000-0000000000aa', null, null)$$,
  'BR-19-A hushållet ser namnet, och bara den egna raden ändrades');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty($$select name from public.members where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$,
  'BR-8-C ett annat hushåll får noll rader');
select is(public.save_my_name('Bo'), true, 'BR-19-A en medlem i ett annat hushåll sparar sitt namn');
select is(public.save_my_name(' '), true, 'BR-19-A ett tomt namn tar bort det');
select results_eq('select name from public.members', $$values (null::text)$$, 'BR-19-A utan namn finns inget namn');
insert into codes select public.create_invite();

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is(public.save_my_name('Cleo'), null, 'BR-8-C ett konto utan hushåll sparar inget namn');
select is(public.save_my_start_tab('list'), null, 'BR-8-C ett konto utan hushåll sparar ingen startflik');
select is(public.accept_invite((select invite ->> 'code' from codes)), 'joined', 'BR-14-D Cleo går med');
select results_eq($$select start_tab from public.members where user_id = '00000000-0000-0000-0000-00000000000c'$$, $$values (null::public.start_tab)$$,
  'BR-14-D den som går med har inte valt startflik, så appen frågar');

select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok($$select public.save_my_name('Någon')$$, '42501', null, 'BR-8-C en utloggad sparar inget namn');
select throws_ok($$select public.save_my_start_tab('list')$$, '42501', null, 'BR-8-C en utloggad sparar ingen startflik');

reset role;
select results_eq($$select name, start_tab from public.members where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  $$values ('Anna', 'list'::public.start_tab)$$, 'BR-19-A de andras ändringar rörde inte Annas profil');

select * from finish();
rollback;
