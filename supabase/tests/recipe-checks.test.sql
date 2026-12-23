-- BR-11-D: the review of how rows were read. BR-8-C: it stays in the household. Everything here is rolled back.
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
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);
insert into public.recipes (id, household_id, title, source_url, minutes, servings) values
  ('cccccccc-0000-0000-0000-000000000001', null, 'Gemensam gryta', null, 30, 4),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'Bos gryta', 'https://exempel.se/b', 30, 4);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select lives_ok($$insert into public.recipe_checks (recipe_id, total, unsure, wrong) values ('cccccccc-0000-0000-0000-000000000001', 5, 0, '{}')$$, 'BR-11-D en medlem granskar ett gemensamt recept');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select from public.recipe_checks', 'BR-8-C en medlem ser inte det andra hushållets granskning');
select lives_ok($$insert into public.recipe_checks (recipe_id, total, unsure, wrong) values ('cccccccc-0000-0000-0000-000000000001', 5, 1, '{"2 dl ris"}')$$, 'BR-11-D två hushåll granskar samma recept');
select lives_ok($$update public.recipe_checks set wrong = '{}' where recipe_id = 'cccccccc-0000-0000-0000-000000000001'$$, 'BR-11-D en granskning går att ändra');
select throws_ok($$insert into public.recipe_checks (recipe_id, total, unsure, wrong) values ('bbbbbbbb-0000-0000-0000-000000000001', 5, 0, '{}')$$, '42501', null, 'BR-8-C det andra hushållets recept går inte att granska');
select throws_ok($$update public.recipe_checks set recipe_id = 'bbbbbbbb-0000-0000-0000-000000000001'$$, '42501', null, 'BR-8-C granskningen går inte att flytta till det andra hushållets recept');
select throws_ok($$insert into public.recipe_checks (household_id, recipe_id, total, unsure, wrong) values ('bbbbbbbb-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000001', 5, 0, '{}')$$, '42501', null, 'BR-8-C ingen granskar åt det andra hushållet');
select throws_ok($$update public.recipe_checks set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, '42501', null, 'BR-8-C granskningen går inte att ge till det andra hushållet');
select throws_ok('delete from public.recipe_checks', '42501', null, 'BR-8-C ingen tar bort granskningar');
select throws_ok($$update public.recipe_checks set unsure = 5, wrong = '{"x"}'$$, '23514', null, 'BR-11-D en osäker rad räknas inte också som fel');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select from public.recipe_checks', 'BR-8-C ett konto utan hushåll ser inga granskningar');
select throws_ok($$insert into public.recipe_checks (recipe_id, total, unsure, wrong) values ('cccccccc-0000-0000-0000-000000000001', 5, 0, '{}')$$, '42501', null, 'BR-8-C ett konto utan hushåll granskar inget');

select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select from public.recipe_checks', '42501', null, 'BR-8-C en utloggad ser inga granskningar');
select throws_ok($$insert into public.recipe_checks (recipe_id, total, unsure, wrong) values ('cccccccc-0000-0000-0000-000000000001', 5, 0, '{}')$$, '42501', null, 'BR-8-C en utloggad granskar inget');

reset role;
select results_eq('select total, unsure, wrong from public.recipe_checks where recipe_id = ''cccccccc-0000-0000-0000-000000000001'' order by unsure', $$values (5, 0, '{}'::text[]), (5, 1, '{}'::text[])$$, 'BR-8-C båda granskningarna är orörda av varandra');
select * from finish();
rollback;
