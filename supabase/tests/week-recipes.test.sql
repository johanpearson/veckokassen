-- BR-2-B: the week's recipes. BR-8-C: they stay in the household. Everything here is rolled back.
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
insert into public.recipes (id, household_id, title, minutes, servings) values
  ('cccccccc-0000-0000-0000-000000000001', null, 'Gemensam gryta', 30, 4),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'Annas gryta', 30, 4),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'Bos gryta', 30, 4);
insert into public.recipes (id, household_id, title, minutes, servings)
  select ('dddddddd-0000-0000-0000-00000000000' || number)::uuid, null, 'Rätt ' || number, 30, 4 from generate_series(1, 9) as number;

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select lives_ok($$insert into public.week_recipes (week, recipe_id) values ('2026-W53', 'cccccccc-0000-0000-0000-000000000001')$$, 'BR-2-B ett gemensamt recept läggs i veckan');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select * from public.week_recipes', 'BR-8-C en medlem ser inte det andra hushållets vecka');
select lives_ok($$insert into public.week_recipes (week, recipe_id) values
  ('2026-W53', 'cccccccc-0000-0000-0000-000000000001'), ('2026-W53', 'aaaaaaaa-0000-0000-0000-000000000001'), ('2027-W01', 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  'BR-2-B samma recept går att lägga i två veckor, och i två hushåll');
select throws_ok($$insert into public.week_recipes (week, recipe_id) values ('2026-W53', 'bbbbbbbb-0000-0000-0000-000000000001')$$,
  '42501', null, 'BR-8-C det andra hushållets recept går inte att lägga i veckan');
select throws_ok($$insert into public.week_recipes (household_id, week, recipe_id) values ('bbbbbbbb-0000-0000-0000-000000000000', '2026-W53', 'cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'BR-8-C det går inte att lägga recept i det andra hushållets vecka');
select throws_ok($$update public.week_recipes set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  '42501', null, 'BR-8-C en vecka går inte att ge till det andra hushållet');
select throws_ok(format('insert into public.week_recipes (week, recipe_id) values (%L, %L)', week, 'cccccccc-0000-0000-0000-000000000001'),
  '23514', null, 'BR-2-B veckan ' || week || ' finns inte') from unnest(array['2026-W00', '2026-W54', '2026-53', '']) as week;
select results_eq($$update public.week_recipes set lunchboxes = 3 where week = '2027-W01' returning lunchboxes::int$$, 'values (3)', 'BR-3-A matlådor sparas på ett recept i veckan');
select throws_ok(format('update public.week_recipes set lunchboxes = %s', lunchboxes), '23514', null, 'BR-3-A går inte att spara: ' || lunchboxes || ' matlådor') from unnest(array[-1, 13]) as lunchboxes;
select throws_ok(format('update public.week_recipes set %s', change), '42501', null, 'BR-3-A bara matlådorna går att ändra: ' || change)
  from unnest(array[$$week = '2027-W02'$$, $$recipe_id = 'cccccccc-0000-0000-0000-000000000001'$$]) as change;
-- Without "where" only the rule itself applies. The last test shows that household b was left alone.
select lives_ok('update public.week_recipes set lunchboxes = 1', 'BR-8-C ändra matlådor utan villkor är tillåtet');

-- BR-15: the days of the dishes. In week 10 only household a has dishes, and household b gets one in the end.
create function pg_temp.days(week text) returns table (title text, day int) language sql as $$
  select recipe.title, dish.day::int from public.week_recipes as dish join public.recipes as recipe on recipe.id = dish.recipe_id where dish.week = days.week order by dish.day, recipe.title
$$;
select lives_ok($$insert into public.week_recipes (week, recipe_id, day) values
  ('2027-W10', 'dddddddd-0000-0000-0000-000000000001', 3), ('2027-W10', 'dddddddd-0000-0000-0000-000000000002', 5)$$, 'BR-15-A rätter får en dag');
select lives_ok($$insert into public.week_recipes (week, recipe_id) values ('2027-W10', 'dddddddd-0000-0000-0000-000000000003')$$, 'BR-15-A en äldre app säger ingen dag');
select lives_ok($$insert into public.week_recipes (week, recipe_id, day) values ('2027-W10', 'dddddddd-0000-0000-0000-000000000004', 3)$$, 'BR-15-B två kan välja samma dag samtidigt');
select results_eq($$select * from pg_temp.days('2027-W10')$$, $$values ('Rätt 3', 1), ('Rätt 1', 3), ('Rätt 4', 4), ('Rätt 2', 5)$$,
  'BR-15-B utan dag blir det veckans första lediga, och är dagen tagen blir det nästa lediga');
select is(public.move_dish('2027-W10', 'dddddddd-0000-0000-0000-000000000001', 7), true, 'BR-15-B en rätt flyttas till en ledig dag');
select is(public.move_dish('2027-W10', 'dddddddd-0000-0000-0000-000000000002', 1), true, 'BR-15-B en rätt byter plats med en annan');
select is(public.move_dish('2027-W10', 'dddddddd-0000-0000-0000-000000000002', 1), true, 'BR-15-B samma flytt en gång till ändrar inget');
select results_eq($$select * from pg_temp.days('2027-W10')$$, $$values ('Rätt 2', 1), ('Rätt 4', 4), ('Rätt 3', 5), ('Rätt 1', 7)$$, 'BR-15-B ingen rätt försvinner i ett byte');
select is(public.move_dish('2027-W10', 'cccccccc-0000-0000-0000-000000000001', 2), false, 'BR-15-B en rätt som någon har tagit bort går inte att flytta');
select throws_ok(format('select public.move_dish(%L, %L, %s)', '2027-W10', 'dddddddd-0000-0000-0000-000000000001', day), '23514', null, 'BR-15-B dag ' || day || ' finns inte') from unnest(array[0, 8]) as day;
select lives_ok($$select public.change_week('2027-W10', '[{"id": "dddddddd-0000-0000-0000-000000000005", "day": 1}, {"id": "dddddddd-0000-0000-0000-000000000004", "day": 5}, {"id": "dddddddd-0000-0000-0000-000000000003", "day": 4}]', '{dddddddd-0000-0000-0000-000000000002}')$$,
  'BR-15-A en ny vecka läggs ut');
select results_eq($$select * from pg_temp.days('2027-W10')$$, $$values ('Rätt 5', 1), ('Rätt 3', 4), ('Rätt 4', 5), ('Rätt 1', 7)$$, 'BR-15-A den nya tar den borttagnas dag, två byter dag och resten ligger kvar');
select lives_ok($$insert into public.week_recipes (week, recipe_id, day) select '2027-W10', ('dddddddd-0000-0000-0000-00000000000' || number)::uuid, 7 from generate_series(6, 9) as number$$, 'BR-15-B fler rätter än dagar går att spara');
select is((select count(*)::int from public.week_recipes where week = '2027-W10' and day is null), 4, 'BR-15-B de som inte får plats efter dagen de valdes för har ingen dag');
select lives_ok($$insert into public.week_recipes (week, recipe_id, day) values ('2027-W11', 'dddddddd-0000-0000-0000-000000000001', null), ('2027-W11', 'dddddddd-0000-0000-0000-000000000002', 3)$$, 'BR-15-B en rensad vecka går att lägga tillbaka');
select results_eq($$select * from pg_temp.days('2027-W11')$$, $$values ('Rätt 2', 3), ('Rätt 1', null)$$, 'BR-15-B en rätt som inte hade någon dag får ingen när veckan läggs tillbaka');
select throws_ok($$select public.change_week('2027-W10', '[{"id": "bbbbbbbb-0000-0000-0000-000000000001", "day": 2}]', '{}')$$, '42501', null, 'BR-8-C det andra hushållets recept går inte att lägga ut');
delete from public.week_recipes where week in ('2027-W10', '2027-W11');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is(public.move_dish('2027-W01', 'aaaaaaaa-0000-0000-0000-000000000001', 5), false, 'BR-8-C det andra hushållets rätt går inte att flytta');
select lives_ok($$select public.change_week('2027-W01', '[]', '{aaaaaaaa-0000-0000-0000-000000000001}')$$, 'BR-8-C det andra hushållets rätt går inte att ta bort');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select week, recipe_id::text from public.week_recipes order by 1, 2',
  $$values ('2026-W53', 'aaaaaaaa-0000-0000-0000-000000000001'), ('2026-W53', 'cccccccc-0000-0000-0000-000000000001'), ('2027-W01', 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  'BR-2-B den andra i hushållet ser samma veckor');
select isnt_empty($$delete from public.week_recipes where week = '2026-W53' and recipe_id = 'cccccccc-0000-0000-0000-000000000001' returning 1$$,
  'BR-2-B den andra i hushållet tar bort ett recept ur veckan');
select isnt_empty($$delete from public.recipes where id = 'aaaaaaaa-0000-0000-0000-000000000001' returning 1$$, 'BR-12-B ett eget recept som ligger i veckan går att ta bort');
select is_empty('select * from public.week_recipes', 'BR-2-B ett borttaget recept försvinner ur veckan');
select results_eq($$insert into public.week_recipes (week, recipe_id, added_at, lunchboxes) values ('2026-W53', 'cccccccc-0000-0000-0000-000000000001', '2026-12-28T10:00:00.123456Z', 2) returning added_at, lunchboxes::int$$,
  $$values ('2026-12-28T10:00:00.123456Z'::timestamptz, 2)$$, 'BR-2-E ett recept går att lägga tillbaka på sin plats, med sina matlådor');
select throws_ok($$insert into public.week_recipes (household_id, week, recipe_id, added_at, lunchboxes) values ('bbbbbbbb-0000-0000-0000-000000000000', '2027-W01', 'cccccccc-0000-0000-0000-000000000001', now(), 2)$$,
  '42501', null, 'BR-8-C men inte i det andra hushållets vecka');
-- Without "where" only the rule itself applies. The last test shows that household b was left alone.
select lives_ok('delete from public.week_recipes', 'BR-8-C ta bort utan villkor är tillåtet');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.week_recipes', 'BR-8-C ett konto utan hushåll ser ingen vecka');
select throws_ok($$insert into public.week_recipes (week, recipe_id) values ('2026-W53', 'cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'BR-8-C ett konto utan hushåll kan inte lägga recept i en vecka');
select is_empty('update public.week_recipes set lunchboxes = 5 returning 1', 'BR-8-C ett konto utan hushåll kan inte välja matlådor');
select is(public.move_dish('2026-W53', 'cccccccc-0000-0000-0000-000000000001', 5), false, 'BR-8-C ett konto utan hushåll kan inte flytta en rätt');
select throws_ok($$select public.change_week('2026-W53', '[{"id": "cccccccc-0000-0000-0000-000000000001", "day": 2}]', '{}')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte lägga ut en vecka');

-- Signed out.
select set_config('role', 'anon', true);
select throws_ok('select * from public.week_recipes', '42501', null, 'BR-8-C en utloggad kan inte läsa veckan');
select throws_ok($$insert into public.week_recipes (week, recipe_id) values ('2026-W53', 'cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'BR-8-C en utloggad kan inte lägga recept i en vecka');
select throws_ok('update public.week_recipes set lunchboxes = 5', '42501', null, 'BR-8-C en utloggad kan inte välja matlådor');
select throws_ok($$select public.move_dish('2026-W53', 'cccccccc-0000-0000-0000-000000000001', 5)$$, '42501', null, 'BR-8-C en utloggad kan inte flytta en rätt');
select throws_ok($$select public.change_week('2026-W53', '[]', '{}')$$, '42501', null, 'BR-8-C en utloggad kan inte lägga ut en vecka');

-- Seen without row rules.
reset role;
select results_eq($$select household_id::text, lunchboxes::int, day::int from public.week_recipes where household_id in ('aaaaaaaa-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000')$$, $$values ('bbbbbbbb-0000-0000-0000-000000000000', null::int, 1)$$, 'BR-8-C det andra hushållets vecka är orörd');

select * from finish();
rollback;
