-- BR-11-A: the starter pack is there from the start. BR-8-C: only members read it, and nobody changes it. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
-- Also recipes that other tests have added are shared, so look for the ids of the pack.
create view pg_temp.pack with (security_invoker = true) as select * from public.recipes where id::text like '00000000-0000-4000-8000-%';
create view pg_temp.pack_rows with (security_invoker = true) as select * from public.recipe_ingredients where recipe_id::text like '00000000-0000-4000-8000-%';
grant select, update, delete on pg_temp.pack to authenticated;
grant select, delete on pg_temp.pack_rows to authenticated;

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

select is_empty($$select from pg_temp.pack where household_id is not null or source_url is not null or own_steps is null$$, 'BR-11-A recepten är gemensamma, har steg och ingen länk');
select is_empty($$select from pg_temp.pack_rows where status <> 'clear'$$, 'BR-11-D alla rader är säkra');
select is((select title from pg_temp.pack where id = '00000000-0000-4000-8000-000000000070'), 'Kålpudding', 'BR-11-A recept 70 heter Kålpudding');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from pg_temp.pack), 71::bigint, 'BR-11-A en medlem ser hela startpaketet');
select is((select count(distinct recipe_id) from pg_temp.pack_rows), 71::bigint, 'BR-11-A varje recept har ingredienser');
select is_empty($$update pg_temp.pack set title = 'Kapat' returning id$$, 'BR-8-C en medlem ändrar inte startpaketet');
select is_empty($$delete from pg_temp.pack returning id$$, 'BR-8-C en medlem tar inte bort ur startpaketet');
select is_empty($$delete from pg_temp.pack_rows returning recipe_id$$, 'BR-8-C en medlem tar inte bort ingredienser ur startpaketet');
select throws_ok($$insert into public.recipe_ingredients values ('00000000-0000-4000-8000-000000000001', 99, 'x', 'skipped')$$, '42501', null, 'BR-8-C en medlem lägger inte till ingredienser i startpaketet');
select throws_ok($$select public.save_own_recipe('00000000-0000-4000-8000-000000000001', 'Kapat', 1, 1, null, '[]')$$, '42501', null, 'BR-8-C appens sätt att spara skriver inte över startpaketet');
select throws_ok($$insert into public.recipes (title, minutes, servings) values ('Gemensamt', 1, 1)$$, '42501', null, 'BR-8-C en medlem lägger inte till gemensamma recept');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from pg_temp.pack), 71::bigint, 'BR-11-A det andra hushållet ser också startpaketet');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select from pg_temp.pack', 'BR-8-C ett konto utan hushåll ser inte startpaketet');
select is_empty('select from pg_temp.pack_rows', 'BR-8-C ett konto utan hushåll ser inga ingredienser');

select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select * from public.recipes', '42501', null, 'BR-8-C en utloggad ser inte startpaketet');
select throws_ok('select * from public.recipe_ingredients', '42501', null, 'BR-8-C en utloggad ser inga ingredienser');

select * from finish();
rollback;
