-- BR-20-C: the owner chooses the day that the statistics count from. Nothing is deleted.
-- Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;

-- Anna owns household a and Adam lives there too. Bo owns household b. Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000aa', 'adam@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (household_id, user_id, age_group, portion_factor, is_owner) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1, true),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000aa', 'adult', 1, false),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1, true);
insert into public.purchases (household_id, source, item, bought_on, kronor, is_estimated) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'test', 'mjölk', '2020-12-28', 15, true);

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000aa');
select is(public.reset_statistics('2020-12-29'), false, 'BR-20-C bara ägaren återställer statistiken');
select throws_ok($$update public.households set statistics_from = '2020-12-29'$$, '42501', null, 'BR-20-C ingen återställer den vid sidan av funktionen');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is(public.reset_statistics('2020-12-29'), false, 'BR-20-C ett konto utan hushåll har ingen statistik att återställa');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select statistics_from from public.households', 'values (null::date)', 'BR-20-C från början räknas allt');
select is(public.reset_statistics('2020-12-29'), true, 'BR-20-C ägaren återställer statistiken');
select is(public.reset_statistics(null), false, 'BR-20-C utan dag går det inte, så en återställning går inte att ångra');
select isnt_empty('select 1 from public.purchases', 'BR-20-C det ni har köpt finns kvar');

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000aa');
select results_eq('select statistics_from from public.households', $$values ('2020-12-29'::date)$$, 'BR-20-C de andra i hushållet får samma dag');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select results_eq('select statistics_from from public.households', 'values (null::date)', 'BR-20-C ett annat hushåll påverkas inte');

select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok($$select public.reset_statistics('2020-12-29')$$, '42501', null, 'BR-20-C utan konto går det inte');

select * from finish();
rollback;
