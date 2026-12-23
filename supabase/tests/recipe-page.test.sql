-- BR-12-A: the heart. BR-8-C: a household's own notes stay in the household. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.save_link() returns uuid language sql as $$
  select public.save_recipe('Gryta', 'https://exempel.se/gryta', 30, 4, '[{"original": "2 dl ris", "status": "clear", "item": "ris", "amount": 2, "unit": "dl"}]');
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
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'Bos gryta', 30, 4);

-- Bo saves the shared recipe and writes about it.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select lives_ok($$insert into public.saved_recipes (recipe_id) values ('cccccccc-0000-0000-0000-000000000001')$$, 'BR-12-A ett gemensamt recept går att spara');
select lives_ok($$insert into public.recipe_notes (recipe_id, text) values ('cccccccc-0000-0000-0000-000000000001', 'Bos anteckning')$$,
  'BR-12-A ett gemensamt recept får egna anteckningar');

-- Anna does the same, for her own household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select * from public.recipe_notes', 'BR-8-C en medlem ser inte det andra hushållets anteckningar');
select lives_ok($$insert into public.saved_recipes (recipe_id) values ('cccccccc-0000-0000-0000-000000000001')$$, 'BR-12-A två hushåll sparar samma gemensamma recept');
select lives_ok($$insert into public.recipe_notes (recipe_id, text) values ('cccccccc-0000-0000-0000-000000000001', 'Annas anteckning')$$,
  'BR-8-C två hushåll skriver om samma recept');
select lives_ok('select pg_temp.save_link()', 'BR-12-A en länk sparas');
select lives_ok($$insert into public.recipe_notes (recipe_id, text) select id, 'marinera kvällen innan' from public.recipes where source_url = 'https://exempel.se/gryta'$$,
  'BR-12-A en anteckning till ett recept från nätet');
select lives_ok('select pg_temp.save_link()', 'BR-12-A samma länk sparas igen');
select isnt_empty($$select from public.recipe_notes where text = 'marinera kvällen innan'$$, 'BR-12-A anteckningen finns kvar när samma länk sparas igen');

select throws_ok($$insert into public.recipe_notes (recipe_id, text) values ('bbbbbbbb-0000-0000-0000-000000000001', 'x')$$,
  '42501', null, 'BR-8-C det går inte att skriva om det andra hushållets recept');
select throws_ok($$update public.recipe_notes set recipe_id = 'bbbbbbbb-0000-0000-0000-000000000001' where text = 'Annas anteckning'$$,
  '42501', null, 'BR-8-C en anteckning går inte att flytta till det andra hushållets recept');
select throws_ok($$insert into public.recipe_notes (household_id, recipe_id, text) values ('bbbbbbbb-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000001', 'x')$$,
  '42501', null, 'BR-8-C det går inte att skriva åt det andra hushållet');
select throws_ok($$update public.recipe_notes set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  '42501', null, 'BR-8-C en anteckning går inte att ge till det andra hushållet');
select throws_ok($$update public.recipe_notes set text = ' '$$, '23514', null, 'BR-12-A en tom anteckning tas bort i stället');
select throws_ok($$update public.recipe_notes set text = repeat('x', 10001)$$, '23514', null, 'BR-12-A en anteckning har en rimlig längd');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select ok(not public.save_recipe_notes('cccccccc-0000-0000-0000-000000000001', '', 'Alis text'), 'BR-12-A en anteckning som skrevs under tiden skrivs inte över');
select ok(not public.save_recipe_notes('cccccccc-0000-0000-0000-000000000001', 'gammal text', 'Alis text'), 'BR-12-A en anteckning som ändrades under tiden skrivs inte över');
select ok(not public.save_recipe_notes('cccccccc-0000-0000-0000-000000000001', 'gammal text', ''), 'BR-12-A en anteckning som ändrades under tiden tas inte bort');
select ok(public.save_recipe_notes('cccccccc-0000-0000-0000-000000000001', '', 'Annas anteckning'), 'BR-12-A samma text en gång till är sparad');
select results_eq('select text from public.recipe_notes order by text', $$values ('Annas anteckning'), ('marinera kvällen innan')$$,
  'BR-12-A den andra i hushållet ser anteckningarna');
select ok(public.save_recipe_notes('cccccccc-0000-0000-0000-000000000001', 'Annas anteckning', 'Alis ändring'), 'BR-12-A den andra i hushållet ändrar en anteckning');
select isnt_empty($$delete from public.saved_recipes where recipe_id = 'cccccccc-0000-0000-0000-000000000001' returning recipe_id$$, 'BR-12-A ett recept går att ta bort ur Våra recept');
select isnt_empty($$select from public.recipe_notes where text = 'Alis ändring'$$, 'BR-12-A anteckningen finns kvar när receptet tas bort ur Våra recept');
select ok(public.save_recipe_notes(recipe_id, text, ''), 'BR-12-A en tömd anteckning tas bort') from public.recipe_notes where text = 'marinera kvällen innan';
select ok(public.save_recipe_notes(id, '', 'ny text'), 'BR-12-A en ny anteckning efter den borttagna') from public.recipes where source_url = 'https://exempel.se/gryta';
select results_eq('select text from public.recipe_notes order by text', $$values ('Alis ändring'), ('ny text')$$, 'BR-12-A bara de senaste texterna finns kvar');
-- Without "where" only the rule for the command itself applies. The last tests show that household b was left alone.
select lives_ok($$update public.recipe_notes set text = 'x'$$, 'BR-8-C ändra utan villkor är tillåtet för anteckningar');
select lives_ok('delete from public.recipe_notes', 'BR-8-C ta bort utan villkor är tillåtet för anteckningar');
select lives_ok('delete from public.saved_recipes', 'BR-8-C ta bort utan villkor är tillåtet för sparade recept');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.recipe_notes', 'BR-8-C ett konto utan hushåll ser inga anteckningar');
select throws_ok($$insert into public.recipe_notes (recipe_id, text) values ('cccccccc-0000-0000-0000-000000000001', 'x')$$,
  '42501', null, 'BR-8-C ett konto utan hushåll skriver inga anteckningar');
select throws_ok($$insert into public.saved_recipes (recipe_id) values ('cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'BR-8-C ett konto utan hushåll sparar inget');

-- A signed-out visitor.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select * from public.recipe_notes', '42501', null, 'BR-8-C en utloggad ser inga anteckningar');
select throws_ok($$select public.save_recipe_notes('cccccccc-0000-0000-0000-000000000001', '', 'x')$$, '42501', null, 'BR-8-C en utloggad skriver inga anteckningar');
select throws_ok('delete from public.saved_recipes', '42501', null, 'BR-8-C en utloggad tar inte bort något');

-- Seen without row rules.
reset role;
select results_eq($$select text from public.recipe_notes where recipe_id = 'cccccccc-0000-0000-0000-000000000001'$$, $$values ('Bos anteckning')$$, 'BR-8-C det andra hushållets anteckningar är orörda');
select results_eq($$select household_id from public.saved_recipes where recipe_id = 'cccccccc-0000-0000-0000-000000000001'$$, $$values ('bbbbbbbb-0000-0000-0000-000000000000'::uuid)$$, 'BR-8-C det andra hushållets sparade recept är orörda');

select * from finish();
rollback;
