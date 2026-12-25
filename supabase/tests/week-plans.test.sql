-- BR-1-A: the choices for the week. BR-8-C: they stay in the household. Everything here is rolled back.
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

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is(public.change_week_plan('2026-W52', '{"adults": 5}'), '{"adults": 5}', 'BR-1-A det första valet sparas');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select * from public.week_plans', 'BR-8-C en medlem ser inte det andra hushållets val');
select is(public.change_week_plan('2026-W52', '{"adults": 2, "children": ["child_1_3"]}'), '{"adults": 2, "children": ["child_1_3"]}', 'BR-8-C det andra hushållets val är inte förval');
select is(public.change_week_plan('2027-W01', '{"dinners": 5}'), '{"adults": 2, "children": ["child_1_3"], "dinners": 5}', 'BR-1-A en ny vecka börjar med valen från den senaste veckan före');
select is(public.change_week_plan('2026-W53', '{"adults": 3}'), '{"adults": 3, "children": ["child_1_3"]}', 'BR-1-A en vecka tar inte över val från en senare vecka');
select throws_ok(format('select public.change_week_plan(%L, %L)', '2027-W01', change), '23514', null, 'BR-1-A går inte att spara: ' || change)
  from unnest(array['{"adults": 0}', '{"adults": 13}', '{"adults": 1.5}', '{"adults": "2"}', '{"adults": null}', '{"dinners": 0}', '{"dinners": 8}',
    '{"children": 1}', '{"children": ["adult"]}', '{"children": [["child_1_3"]]}', '{"children": null}', '{"weight": 80}', '[]',
    '{"children": ["child_1_3","child_1_3","child_1_3","child_1_3","child_1_3","child_1_3","child_1_3","child_1_3","child_1_3","child_1_3","child_1_3","child_1_3","child_1_3"]}']) as change;
select is(public.change_week_plan('2027-W02', '{"fisk": 2, "vego": 0, "kyckling": 3, "nöt": 1, "fläsk": null}'),
  '{"adults": 2, "children": ["child_1_3"], "dinners": 5, "fisk": 2, "vego": 0, "kyckling": 3, "nöt": 1, "fläsk": null}', 'BR-1-B hur ofta sparas för varje mattyp, även Fritt');
select is(public.change_week_plan('2027-W02', '{"fisk": null}') -> 'fisk', 'null', 'BR-1-B Fritt ersätter ett tidigare antal');
select throws_ok(format('select public.change_week_plan(%L, %L)', '2027-W02', change), '23514', null, 'BR-1-B går inte att spara: ' || change)
  from unnest(array['{"fisk": 4}', '{"fisk": -1}', '{"vego": "2"}', '{"kyckling": 1.5}', '{"nöt": [1]}', '{"fläsk": 7}', '{"annat": 1}']) as change;
select throws_ok($$select public.change_week_plan('2026-W54', '{"adults": 2}')$$, '23514', null, 'BR-1-A veckan 2026-W54 finns inte');
select throws_ok($$insert into public.week_plans (household_id, week, preferences) values ('bbbbbbbb-0000-0000-0000-000000000000', '2026-W53', '{}')$$,
  '42501', null, 'BR-8-C det går inte att välja åt det andra hushållet');
select throws_ok($$update public.week_plans set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  '42501', null, 'BR-8-C valen går inte att ge till det andra hushållet');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select is(public.change_week_plan('2027-W01', '{"adults": 4}'), '{"adults": 4, "children": ["child_1_3"], "dinners": 5}', 'BR-1-A den andra i hushållet ändrar ett val utan att skriva över de andra');
select results_eq('select week, preferences from public.week_plans order by week',
  $$values ('2026-W52', '{"adults": 2, "children": ["child_1_3"]}'::jsonb), ('2026-W53', '{"adults": 3, "children": ["child_1_3"]}'), ('2027-W01', '{"adults": 4, "children": ["child_1_3"], "dinners": 5}'),
    ('2027-W02', '{"adults": 2, "children": ["child_1_3"], "dinners": 5, "fisk": null, "vego": 0, "kyckling": 3, "nöt": 1, "fläsk": null}')$$,
  'BR-1-A en ändring gäller bara sin vecka');
-- Without "where" only the rule itself applies. The last test shows that household b was left alone.
select lives_ok($$update public.week_plans set preferences = '{"adults": 1}'$$, 'BR-8-C ändra utan villkor är tillåtet');

select is(public.change_week_plan('2027-W03', '{"snabb": true, "enkel": true, "långkok": false, "matlåda": true}'),
  '{"adults": 1, "snabb": true, "enkel": true, "långkok": false, "matlåda": true}', 'BR-1-C flera stilar sparas samtidigt');
select is(public.change_week_plan('2027-W04', '{"snabb": false}'),
  '{"adults": 1, "snabb": false, "enkel": true, "långkok": false, "matlåda": true}', 'BR-1-C stilarna finns kvar nästa vecka, och en ändras utan de andra');
select throws_ok(format('select public.change_week_plan(%L, %L)', '2027-W04', change), '23514', null, 'BR-1-C går inte att spara: ' || change)
  from unnest(array['{"snabb": 1}', '{"enkel": "true"}', '{"långkok": null}', '{"matlåda": [true]}', '{"billig": true}']) as change;

select is(public.change_week_plan('2027-W05', '{"lunchboxes": 12}') -> 'lunchboxes', '12', 'BR-3-A antalet matlådor sparas');
select is(public.change_week_plan('2027-W06', '{"adults": 2}') -> 'lunchboxes', '12', 'BR-3-A matlådorna finns kvar nästa vecka');
select throws_ok(format('select public.change_week_plan(%L, %L)', '2027-W06', change), '23514', null, 'BR-3-A går inte att spara: ' || change)
  from unnest(array['{"lunchboxes": 13}', '{"lunchboxes": -1}', '{"lunchboxes": 1.5}', '{"lunchboxes": "2"}', '{"lunchboxes": null}']) as change;

select is(public.change_week_plan('2027-W07', '{"priceLevel": "budget", "budget": 900}') - '{adults,snabb,enkel,långkok,matlåda,lunchboxes}'::text[], '{"priceLevel": "budget", "budget": 900}', 'BR-5-A en budget i kronor sparas');
select is(public.change_week_plan('2027-W08', '{"priceLevel": "cheapest"}') -> 'budget', '900', 'BR-5-A beloppet finns kvar nästa vecka, även när man väljer så billigt som möjligt');
select is(public.change_week_plan('2027-W09', '{"adults": 2}') -> 'priceLevel', '"cheapest"', 'BR-5-A så billigt som möjligt finns kvar nästa vecka');
select is(public.change_week_plan('2027-W09', '{"priceLevel": "any", "budget": 99999}') -> 'priceLevel', '"any"', 'BR-5-A priset får spela ingen roll');
select throws_ok(format('select public.change_week_plan(%L, %L)', '2027-W09', change), '23514', null, 'BR-5-A går inte att spara: ' || change)
  from unnest(array['{"priceLevel": "free"}', '{"priceLevel": null}', '{"priceLevel": 1}', '{"budget": 0}', '{"budget": -5}', '{"budget": 100000}', '{"budget": 99.5}', '{"budget": "900"}', '{"budget": null}', '{"budget": [900]}']) as change;

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.week_plans', 'BR-8-C ett konto utan hushåll ser inga val');
select throws_ok($$select public.change_week_plan('2026-W53', '{"adults": 2}')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte välja');

-- Signed out.
select set_config('role', 'anon', true);
select throws_ok('select * from public.week_plans', '42501', null, 'BR-8-C en utloggad kan inte läsa valen');
select throws_ok($$select public.change_week_plan('2026-W53', '{"adults": 2}')$$, '42501', null, 'BR-8-C en utloggad kan inte välja');

-- Seen without row rules.
reset role;
select results_eq($$select preferences from public.week_plans where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  $$values ('{"adults": 5}'::jsonb)$$, 'BR-8-C det andra hushållets val är orörda');

select * from finish();
rollback;
