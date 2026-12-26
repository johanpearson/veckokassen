-- BR-8-C: two households never see or change each other's data. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;

-- Anna lives in household a, Bo in household b, and Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (id, household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', null, 'child_1_3', 0.4),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000000', null, 'child_4_9', 0.7);

select hasnt_table('public', 'recipe_checks', '#60 markeringarna från den godkända granskningen är borttagna');
select is_empty(
  $$select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity$$,
  'BR-8-C varje tabell har radregler påslagna');

-- A member of household a.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select id from public.households', $$values ('aaaaaaaa-0000-0000-0000-000000000000'::uuid)$$,
  'BR-8-C en medlem ser bara sitt eget hushåll');
select results_eq('select id from public.members order by id',
  $$values ('aaaaaaaa-0000-0000-0000-000000000001'::uuid), ('aaaaaaaa-0000-0000-0000-000000000002'::uuid)$$,
  'BR-8-C en medlem ser bara medlemmar i sitt eget hushåll');

select isnt_empty($$update public.households set defaults = '{"dinners": 5}' returning id$$,
  'BR-8-C en medlem ändrar sitt eget hushålls förval');
select isnt_empty($$insert into public.members (household_id, age_group, portion_factor)
  values ('aaaaaaaa-0000-0000-0000-000000000000', 'child_10_17', 1) returning id$$,
  'BR-8-C en medlem lägger till ett barn i sitt hushåll');
select isnt_empty($$update public.members set portion_factor = 0.5 where id = 'aaaaaaaa-0000-0000-0000-000000000002' returning id$$,
  'BR-8-C en medlem ändrar ett barn i sitt hushåll');

select is_empty($$update public.households set defaults = '{"dinners": 1}' where id = 'bbbbbbbb-0000-0000-0000-000000000000' returning id$$,
  'BR-8-C det andra hushållet går inte att ändra');
select is_empty($$update public.members set portion_factor = 2 where household_id = 'bbbbbbbb-0000-0000-0000-000000000000' returning id$$,
  'BR-8-C det andra hushållets medlemmar går inte att ändra');
select is_empty($$delete from public.members where household_id = 'bbbbbbbb-0000-0000-0000-000000000000' returning id$$,
  'BR-8-C det andra hushållets medlemmar går inte att ta bort');
select throws_ok($$insert into public.members (household_id, age_group, portion_factor)
  values ('bbbbbbbb-0000-0000-0000-000000000000', 'child_1_3', 0.4)$$,
  '42501', null, 'BR-8-C det går inte att lägga till någon i det andra hushållet');
select throws_ok($$delete from public.households where id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  '42501', null, 'BR-8-C det andra hushållet går inte att ta bort');
select throws_ok($$update public.members set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  '42501', null, 'BR-8-C en medlem går inte att flytta till det andra hushållet');
select throws_ok($$insert into public.members (household_id, user_id, age_group, portion_factor)
  values ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000c', 'adult', 1)$$,
  '42501', null, 'BR-8-C en medlem kan inte lägga till någon annans konto');
select throws_ok($$update public.members set user_id = '00000000-0000-0000-0000-00000000000c'$$,
  '42501', null, 'BR-8-C en medlem kan inte koppla ett konto till hushållet');

select throws_ok('update public.members set is_owner = true', '42501', null, 'BR-8-C ingen kan göra sig själv till ägare');
select is_empty($$delete from public.members where user_id is not null returning id$$,
  'BR-8-C en medlem med konto går inte att ta bort');
select isnt_empty($$delete from public.members where id = 'aaaaaaaa-0000-0000-0000-000000000002' returning id$$,
  'BR-8-C en medlem tar bort ett barn i sitt hushåll');

-- Without "where" and "returning" only the rule for the command itself applies, not the rule for reading.
-- The last tests show that household b was left alone.
select lives_ok($$update public.households set defaults = '{"dinners": 7}'$$, 'BR-8-C ändra utan villkor är tillåtet för hushåll');
select lives_ok('update public.members set portion_factor = 3', 'BR-8-C ändra utan villkor är tillåtet för medlemmar');
select lives_ok('delete from public.members', 'BR-8-C ta bort utan villkor är tillåtet för medlemmar');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.households', 'BR-8-C ett konto utan hushåll ser inga hushåll');
select is_empty('select * from public.members', 'BR-8-C ett konto utan hushåll ser inga medlemmar');
select is_empty($$update public.households set defaults = '{}' returning id$$, 'BR-8-C ett konto utan hushåll ändrar inga hushåll');
select is_empty('update public.members set portion_factor = 2 returning id', 'BR-8-C ett konto utan hushåll ändrar inga medlemmar');
select is_empty('delete from public.members returning id', 'BR-8-C ett konto utan hushåll tar inte bort någon');
select throws_ok('insert into public.households default values', '42501', null, 'BR-8-C ett konto kan inte skapa ett hushåll');
select throws_ok($$insert into public.members (household_id, user_id, age_group, portion_factor)
  values ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000c', 'adult', 1)$$,
  '42501', null, 'BR-8-C ingen kan göra sig själv till medlem');
select throws_ok($$insert into public.members (household_id, age_group, portion_factor)
  values ('aaaaaaaa-0000-0000-0000-000000000000', 'adult', 1)$$,
  '42501', null, 'BR-8-C ett konto utan hushåll kan inte lägga till någon');

-- A signed-out visitor.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select * from public.households', '42501', null, 'BR-8-C en utloggad ser inga hushåll');
select throws_ok('select * from public.members', '42501', null, 'BR-8-C en utloggad ser inga medlemmar');
select throws_ok('insert into public.households default values', '42501', null, 'BR-8-C en utloggad kan inte skapa hushåll');
select throws_ok($$update public.households set defaults = '{}'$$, '42501', null, 'BR-8-C en utloggad kan inte ändra hushåll');
select throws_ok('delete from public.households', '42501', null, 'BR-8-C en utloggad kan inte ta bort hushåll');
select throws_ok($$insert into public.members (household_id, age_group, portion_factor)
  values ('aaaaaaaa-0000-0000-0000-000000000000', 'adult', 1)$$, '42501', null, 'BR-8-C en utloggad kan inte lägga till medlemmar');
select throws_ok('update public.members set portion_factor = 2', '42501', null, 'BR-8-C en utloggad kan inte ändra medlemmar');
select throws_ok('delete from public.members', '42501', null, 'BR-8-C en utloggad kan inte ta bort medlemmar');

-- Seen without row rules: nothing in household b changed.
reset role;
select results_eq(
  $$select id, portion_factor from public.members where household_id = 'bbbbbbbb-0000-0000-0000-000000000000' order by id$$,
  $$values ('bbbbbbbb-0000-0000-0000-000000000001'::uuid, 1::numeric), ('bbbbbbbb-0000-0000-0000-000000000002'::uuid, 0.7)$$,
  'BR-8-C det andra hushållets medlemmar är orörda');
select results_eq($$select defaults::jsonb from public.households where id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values ('{}'::jsonb)$$,
  'BR-8-C det andra hushållets förval är orört');
select throws_ok($$insert into public.members (household_id, user_id, age_group, portion_factor)
  values ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1)$$,
  '23505', null, 'BR-8-C ett konto hör till högst ett hushåll');
select throws_ok($$insert into public.members (household_id, user_id, age_group, portion_factor)
  values ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000c', 'child_4_9', 1)$$,
  '23514', null, 'BR-8-C barn är medlemmar utan konto');
select throws_ok($$update public.members set is_owner = true where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '23514', null, 'BR-8-C en ägare har ett konto');
update public.members set is_owner = true where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select throws_ok($$insert into public.members (household_id, user_id, age_group, portion_factor, is_owner)
  values ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000c', 'adult', 1, true)$$,
  '23505', null, 'BR-8-C ett hushåll har högst en ägare');

select * from finish();
rollback;
