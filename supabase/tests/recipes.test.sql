-- BR-8-C: a household's recipes stay in the household. BR-11-D: unsure rows can be told apart. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.save(link text, title text, ingredients jsonb default
  '[{"original": "2 dl ris", "status": "clear", "item": "ris", "amount": 2, "unit": "dl"},
    {"original": "salt", "status": "clear", "item": "salt"},
    {"original": "jordnötter till servering", "status": "skipped"}]') returns uuid language sql as $$
  select public.save_recipe(title => save.title, source_url => link, minutes => 30, servings => 4, ingredients => save.ingredients);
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
-- Two recipes from the starter pack, one of them with a row nobody has solved.
insert into public.recipes (id, title, minutes, servings) values
  ('cccccccc-0000-0000-0000-000000000001', 'Gemensam gryta', 30, 4),
  ('cccccccc-0000-0000-0000-000000000002', 'Gemensam soppa', 20, 4);
insert into public.recipe_ingredients (recipe_id, position, original, status, item, amount, unit) values
  ('cccccccc-0000-0000-0000-000000000001', 1, '2 dl linser', 'clear', 'linser', 2, 'dl'),
  ('cccccccc-0000-0000-0000-000000000002', 1, 'en rejäl näve persilja', 'unsure', null, null, null);

-- Bo saves a recipe.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select lives_ok($$select pg_temp.save('https://exempel.se/bo', 'Bos gryta')$$, 'BR-11-B en medlem sparar ett recept');

-- A member of household a.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select title from public.recipes order by title', $$values ('Gemensam gryta'), ('Gemensam soppa')$$,
  'BR-8-C en medlem ser gemensamma recept men inte det andra hushållets');
select is((select count(*) from public.recipe_ingredients), 2::bigint, 'BR-8-C en medlem ser inte det andra hushållets ingredienser');
select is_empty('select * from public.saved_recipes', 'BR-8-C en medlem ser inte vad det andra hushållet har sparat');

select lives_ok($$select pg_temp.save('https://exempel.se/bo', 'Annas gryta')$$, 'BR-11-B två hushåll kan spara samma länk');
select results_eq(
  $$select r.title, r.minutes, r.servings, r.source_url from public.saved_recipes join public.recipes r on r.id = recipe_id$$,
  $$values ('Annas gryta', 30, 4, 'https://exempel.se/bo')$$,
  'BR-11-B receptet hamnar i Våra recept');
select results_eq(
  $$select i.position, i.original, i.status::text, i.item, i.amount, i.unit::text
    from public.recipe_ingredients i join public.saved_recipes using (recipe_id) order by i.position$$,
  $$values (1, '2 dl ris', 'clear', 'ris', 2::numeric, 'dl'), (2, 'salt', 'clear', 'salt', null, null),
           (3, 'jordnötter till servering', 'skipped', null, null, null)$$,
  'SYN-3-A en överhoppad rad finns kvar som den stod på sidan');

select lives_ok($$select pg_temp.save('https://exempel.se/bo', 'Annas gryta, rättad',
  '[{"original": "3 dl ris", "status": "clear", "item": "ris", "amount": 3, "unit": "dl"}]')$$, 'BR-11-B samma länk går att spara igen');
select results_eq(
  $$select r.title, i.original from public.saved_recipes join public.recipes r on r.id = recipe_id join public.recipe_ingredients i using (recipe_id)$$,
  $$values ('Annas gryta, rättad', '3 dl ris')$$,
  'BR-11-B samma länk två gånger ger ett recept, med det senaste innehållet');

select throws_ok($$select pg_temp.save('https://exempel.se/x', 'Osäker', '[{"original": "lite ris", "status": "unsure"}]')$$,
  '23514', null, 'BR-11-D ett recept med en osäker rad går inte att spara');
select throws_ok($$select pg_temp.save('https://exempel.se/x', 'Tom', '[]')$$, '23514', null, 'BR-11-D ett recept utan ingredienser går inte att spara');
select throws_ok($$select pg_temp.save('https://exempel.se/x', 'Tom', null)$$, '23514', null, 'BR-11-D ingredienser måste skickas med');
select throws_ok($$select pg_temp.save('https://exempel.se/x', 'Utan vara', '[{"original": "2 dl", "status": "clear", "amount": 2, "unit": "dl"}]')$$,
  '23514', null, 'BR-11-D en löst rad har en vara');
select throws_ok($$select pg_temp.save('https://exempel.se/x', 'Utan enhet', '[{"original": "2 ris", "status": "clear", "item": "ris", "amount": 2}]')$$,
  '23514', null, 'BR-11-D en mängd har en enhet');
select throws_ok($$select pg_temp.save('https://exempel.se/x', 'NaN', '[{"original": "ris", "status": "clear", "item": "ris", "amount": "NaN", "unit": "dl"}]')$$,
  '23514', null, 'BR-11-D en mängd är ett tal');
select throws_ok($$select pg_temp.save('javascript:alert(1)', 'Farlig länk')$$, '23514', null, 'BR-11-C en källa är en https-länk');
select throws_ok($$select pg_temp.save('https://exempel.se/' || repeat('x', 2000), 'Lång länk')$$, '23514', null, 'BR-11-C en källa har en rimlig längd');
select throws_ok($$select pg_temp.save('https://exempel.se/x', ' ')$$, '23514', null, 'BR-11-B ett recept har en titel');

-- Around the function, straight at the tables.
select throws_ok($$insert into public.recipes (household_id, title, minutes, servings) values ('bbbbbbbb-0000-0000-0000-000000000000', 'x', 1, 1)$$,
  '42501', null, 'BR-8-C det går inte att lägga ett recept i det andra hushållet');
select throws_ok($$insert into public.recipes (household_id, title, minutes, servings) values (null, 'x', 1, 1)$$,
  '42501', null, 'BR-8-C en medlem kan inte skapa ett gemensamt recept');
select throws_ok('update public.recipes set household_id = null', '42501', null, 'BR-8-C en medlem kan inte göra ett recept gemensamt');
select is_empty($$update public.recipes set title = 'x' where household_id is null returning id$$, 'BR-8-C ett gemensamt recept går inte att ändra');
select throws_ok($$insert into public.recipe_ingredients (recipe_id, position, original, status) values ('cccccccc-0000-0000-0000-000000000001', 9, 'x', 'skipped')$$,
  '42501', null, 'BR-8-C ett gemensamt recept får inga nya ingredienser');
select is_empty($$delete from public.recipe_ingredients where recipe_id = 'cccccccc-0000-0000-0000-000000000001' returning original$$,
  'BR-8-C ett gemensamt recepts ingredienser går inte att ta bort');
select throws_ok($$insert into public.saved_recipes (household_id, recipe_id) values ('bbbbbbbb-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'BR-8-C det går inte att spara åt det andra hushållet');
select throws_ok('delete from public.recipes', '42501', null, 'BR-8-C recept går inte att ta bort än');
-- Without "where" and "returning" only the rule for the command itself applies. The last tests show that household b was left alone.
select lives_ok($$update public.recipes set title = 'Ändrad'$$, 'BR-8-C ändra utan villkor är tillåtet för recept');
select lives_ok('delete from public.recipe_ingredients', 'BR-8-C ta bort utan villkor är tillåtet för ingredienser');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.recipes', 'BR-8-C ett konto utan hushåll ser inga recept, inte ens gemensamma');
select is_empty('select * from public.recipe_ingredients', 'BR-8-C ett konto utan hushåll ser inga ingredienser');
select is_empty('select * from public.saved_recipes', 'BR-8-C ett konto utan hushåll ser inga sparade recept');
select throws_ok($$select pg_temp.save('https://exempel.se/cleo', 'Cleos gryta')$$, '42501', null, 'BR-8-C ett konto utan hushåll sparar inga recept');
select throws_ok($$insert into public.saved_recipes (household_id, recipe_id) values ('aaaaaaaa-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000001')$$,
  '42501', null, 'BR-8-C ett konto utan hushåll sparar inget åt någon annan');

-- A signed-out visitor.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select * from public.recipes', '42501', null, 'BR-8-C en utloggad ser inga recept');
select throws_ok('select * from public.recipe_ingredients', '42501', null, 'BR-8-C en utloggad ser inga ingredienser');
select throws_ok('select * from public.saved_recipes', '42501', null, 'BR-8-C en utloggad ser inga sparade recept');
select throws_ok($$select public.save_recipe('x', null, 1, 1, '[]')$$, '42501', null, 'BR-8-C en utloggad sparar inga recept');

-- Seen without row rules.
reset role;
select results_eq(
  $$select title, (select count(*) from public.recipe_ingredients where recipe_id = id) from public.recipes
    where household_id is null or household_id = 'bbbbbbbb-0000-0000-0000-000000000000' order by title$$,
  $$values ('Bos gryta', 3::bigint), ('Gemensam gryta', 1), ('Gemensam soppa', 1)$$,
  'BR-8-C det andra hushållets och de gemensamma recepten är orörda');
select results_eq(
  $$select title from public.recipes r where household_id is null
    and (select bool_or(status = 'clear') and not bool_or(status = 'unsure') from public.recipe_ingredients where recipe_id = r.id)$$,
  $$values ('Gemensam gryta')$$, 'BR-11-D ett recept med en olöst rad går att skilja ut');

select * from finish();
rollback;
