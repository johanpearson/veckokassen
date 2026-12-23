-- BR-12-B: a household's own recipes, with steps. BR-8-C: they stay in the household. Everything here is rolled back.
begin;
select no_plan();
-- The starter pack has a test of its own.
delete from public.recipes;

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.save_own(id uuid, title text, own_steps text default 'Stek.') returns void language sql as $$
  select public.save_own_recipe(save_own.id, save_own.title, 30, 4, save_own.own_steps,
    jsonb_build_array(jsonb_build_object('original', save_own.title, 'status', 'clear', 'item', 'färs', 'amount', 500, 'unit', 'g')));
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
insert into public.recipes (id, household_id, title, source_url, minutes, servings) values
  ('cccccccc-0000-0000-0000-000000000001', null, 'Gemensam gryta', null, 30, 4),
  ('aaaaaaaa-0000-0000-0000-000000000009', 'aaaaaaaa-0000-0000-0000-000000000000', 'Från nätet', 'https://exempel.se/a', 30, 4);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select lives_ok($$select pg_temp.save_own('bbbbbbbb-0000-0000-0000-000000000001', 'Bos biffar')$$, 'BR-12-B en medlem sparar ett eget recept');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select pg_temp.save_own('aaaaaaaa-0000-0000-0000-000000000001', 'Köttbullar')$$, 'BR-12-B två hushåll har varsitt eget recept');
select lives_ok($$select pg_temp.save_own('aaaaaaaa-0000-0000-0000-000000000002', 'Utan steg', null)$$, 'BR-12-B ett eget recept får sakna steg');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq(
  $$select r.title, r.own_steps, i.original from public.saved_recipes s join public.recipes r on r.id = s.recipe_id join public.recipe_ingredients i on i.recipe_id = r.id order by 1$$,
  $$values ('Köttbullar', 'Stek.', 'Köttbullar'), ('Utan steg', null, 'Utan steg')$$, 'BR-12-B den andra i hushållet ser de egna recepten i Våra recept');
select lives_ok($$select pg_temp.save_own('aaaaaaaa-0000-0000-0000-000000000001', 'Mormors köttbullar', 'Rulla. Stek.')$$, 'BR-12-B samma recept sparas igen');
select results_eq(
  $$select r.title, r.own_steps, i.original from public.recipes r join public.recipe_ingredients i on i.recipe_id = r.id where r.id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  $$values ('Mormors köttbullar', 'Rulla. Stek.', 'Mormors köttbullar')$$, 'BR-12-B ändringen ersätter det gamla innehållet');

select throws_ok($$select pg_temp.save_own('bbbbbbbb-0000-0000-0000-000000000001', 'Kapat')$$, '42501', null, 'BR-8-C det andra hushållets recept går inte att skriva över');
select throws_ok($$select pg_temp.save_own('cccccccc-0000-0000-0000-000000000001', 'Kapat')$$, '42501', null, 'BR-8-C ett gemensamt recept går inte att skriva över');
select throws_ok($$select pg_temp.save_own('aaaaaaaa-0000-0000-0000-000000000009', 'Kapat', null)$$, '23514', null, 'BR-12-B ett recept från nätet sparas inte som eget');
select throws_ok($$update public.recipes set own_steps = 'Sajtens steg' where source_url is not null$$, '23514', null, 'BR-11-C ett recept från nätet får inga steg');
select throws_ok($$select pg_temp.save_own(gen_random_uuid(), 'Långa steg', repeat('x', 20001))$$, '23514', null, 'BR-12-B stegen har en rimlig längd');
select throws_ok($$select public.save_own_recipe(gen_random_uuid(), 'Tom', 30, 4, null, '[]')$$, '23514', null, 'BR-12-B ett eget recept har ingredienser');

select isnt_empty($$delete from public.recipes where id = 'aaaaaaaa-0000-0000-0000-000000000002' returning id$$, 'BR-12-B ett eget recept går att ta bort');
select is_empty($$select from public.saved_recipes where recipe_id = 'aaaaaaaa-0000-0000-0000-000000000002'$$, 'BR-12-B det borttagna receptet är borta ur Våra recept');
-- Without "where" only the rule for the command itself applies. The last test shows what is left.
select lives_ok('delete from public.recipes', 'BR-8-C ta bort utan villkor är tillåtet för recept');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select throws_ok($$select pg_temp.save_own(gen_random_uuid(), 'Cleos gryta')$$, '42501', null, 'BR-8-C ett konto utan hushåll sparar inga egna recept');

-- A signed-out visitor.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok($$select public.save_own_recipe(gen_random_uuid(), 'x', 1, 1, null, '[]')$$, '42501', null, 'BR-8-C en utloggad sparar inga egna recept');
select throws_ok('delete from public.recipes', '42501', null, 'BR-8-C en utloggad tar inte bort recept');

-- Seen without row rules.
reset role;
select results_eq(
  $$select title from public.recipes where household_id is null or household_id in ('aaaaaaaa-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000') order by title$$,
  $$values ('Bos biffar'), ('Från nätet'), ('Gemensam gryta')$$, 'BR-8-C bara hushållets egna recept går att ta bort');

select * from finish();
rollback;
