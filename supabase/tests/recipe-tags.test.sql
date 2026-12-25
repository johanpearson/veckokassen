-- BR-1-B, BR-1-C: what kind of food a recipe is. BR-8-C: only the household's own and imported recipes can be changed. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.save(link text, tags text[]) returns uuid language sql as $$
  select public.save_recipe('Gryta', link, 30, 4, '[{"original": "2 dl ris", "status": "clear", "item": "ris", "amount": 2, "unit": "dl"}]', save.tags);
$$;
create function pg_temp.save_own(id uuid, tags text[]) returns void language sql as $$
  select public.save_own_recipe(save_own.id, 'Eget', 30, 4, null, '[{"original": "2 dl ris", "status": "clear", "item": "ris", "amount": 2, "unit": "dl"}]', save_own.tags);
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

select results_eq(
  $$select title, tags from public.recipes where id in ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000067') order by title$$,
  $$values ('Spaghetti med köttfärssås', array['nöt', 'fläsk', 'enkel', 'matlåda']), ('Ugnsbakad lax med potatis och kall dillsås', array['fisk', 'enkel'])$$,
  'BR-1-B startpaketets taggar är inlästa, och ett recept kan ha flera mattyper');
select is((select count(*) from public.recipes where id::text like '00000000-0000-4000-8000-%' and tags is not null), 71::bigint, 'BR-1-B hela startpaketet har taggar');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select lives_ok($$select pg_temp.save('https://exempel.se/bo', array['vego'])$$, 'BR-1-B ett importerat recept sparas med taggar');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select pg_temp.save('https://exempel.se/a', array['nöt', 'fläsk', 'matlåda'])$$, 'BR-1-B ett importerat recept kan ha flera mattyper');
select lives_ok($$select pg_temp.save_own('aaaaaaaa-0000-0000-0000-000000000001', array['annat'])$$, 'BR-1-B ett eget recept sparas med taggar');
select lives_ok($$select pg_temp.save_own('aaaaaaaa-0000-0000-0000-000000000002', null)$$, 'BR-1-B utan val sparas inga taggar, och appen föreslår');
select results_eq($$select tags from public.recipes where household_id is not null order by tags$$,
  $$values (array['annat']), (array['nöt', 'fläsk', 'matlåda']), (null)$$, 'BR-1-B taggarna är sparade');
select public.save_own_recipe('aaaaaaaa-0000-0000-0000-000000000002', 'Eget', 30, 4, null, '[{"original": "2 dl ris", "status": "clear", "item": "ris", "amount": 2, "unit": "dl"}]');
select is((select tags from public.recipes where id = 'aaaaaaaa-0000-0000-0000-000000000002'), null, 'BR-1-B en app från före taggarna kan fortfarande spara');

update public.recipes set tags = array['fisk'] where id = 'aaaaaaaa-0000-0000-0000-000000000002';
select pg_temp.save_own('aaaaaaaa-0000-0000-0000-000000000002', null), pg_temp.save('https://exempel.se/a', null);
select results_eq($$select tags from public.recipes where household_id is not null order by tags$$,
  $$values (array['annat']), (array['fisk']), (array['nöt', 'fläsk', 'matlåda'])$$, 'BR-1-B ett val finns kvar när receptet sparas igen utan ett nytt');

select throws_ok($$select pg_temp.save('https://exempel.se/x', array['snabbt', 'vego'])$$, '23514', null, 'BR-1-C snabbt räknas från tiden och sparas inte');
select throws_ok($$select pg_temp.save('https://exempel.se/x', array['enkel'])$$, '23514', null, 'BR-1-B sparade taggar har minst en mattyp');
select throws_ok($$select pg_temp.save('https://exempel.se/x', '{}')$$, '23514', null, 'BR-1-B tomma taggar går inte att spara');
select throws_ok($$select pg_temp.save('https://exempel.se/x', array['vego', null])$$, '23514', null, 'BR-1-B en tagg är ett ord');

select isnt_empty($$update public.recipes set tags = array['kyckling'] where source_url = 'https://exempel.se/a' returning id$$, 'BR-1-B taggarna på ett importerat recept går att ändra efteråt');
select isnt_empty($$update public.recipes set tags = array['kyckling'] where id = 'aaaaaaaa-0000-0000-0000-000000000001' returning id$$, 'BR-1-B taggarna på ett eget recept går att ändra efteråt');
select is_empty($$update public.recipes set tags = array['kyckling'] where household_id is null returning id$$, 'BR-8-C startpaketets taggar går inte att ändra');
-- Without "where" only the rule for the command itself applies. The last test shows what is left.
select lives_ok($$update public.recipes set tags = array['annat']$$, 'BR-8-C ändra utan villkor är tillåtet för recept');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select throws_ok($$select pg_temp.save('https://exempel.se/cleo', array['vego'])$$, '42501', null, 'BR-8-C ett konto utan hushåll sparar inga recept');
select lives_ok($$update public.recipes set tags = array['fläsk']$$, 'BR-8-C ett konto utan hushåll når inga recept');

-- A signed-out visitor.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok($$update public.recipes set tags = array['vego']$$, '42501', null, 'BR-8-C en utloggad ändrar inga taggar');
select throws_ok($$select pg_temp.save('https://exempel.se/x', array['vego'])$$, '42501', null, 'BR-8-C en utloggad sparar inga recept');
select throws_ok($$select pg_temp.save_own(gen_random_uuid(), array['vego'])$$, '42501', null, 'BR-8-C en utloggad sparar inga egna recept');

-- Seen without row rules.
reset role;
select is((select tags from public.recipes where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'), array['vego'], 'BR-8-C det andra hushållets taggar är orörda');
select is((select tags from public.recipes where id = '00000000-0000-4000-8000-000000000001'), array['fisk', 'enkel'], 'BR-8-C startpaketets taggar är orörda');

select * from finish();
rollback;
