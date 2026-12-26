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

-- Signed out.
select set_config('role', 'anon', true);
select throws_ok('select * from public.week_recipes', '42501', null, 'BR-8-C en utloggad kan inte läsa veckan');
select throws_ok($$insert into public.week_recipes (week, recipe_id) values ('2026-W53', 'cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'BR-8-C en utloggad kan inte lägga recept i en vecka');
select throws_ok('update public.week_recipes set lunchboxes = 5', '42501', null, 'BR-8-C en utloggad kan inte välja matlådor');

-- Seen without row rules.
reset role;
select results_eq($$select household_id::text, lunchboxes::int from public.week_recipes where household_id in ('aaaaaaaa-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000')$$, $$values ('bbbbbbbb-0000-0000-0000-000000000000', null::int)$$, 'BR-8-C det andra hushållets vecka är orörd');

select * from finish();
rollback;
