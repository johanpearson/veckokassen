-- BR-11-A: recipes that ReceptAPI has removed are deleted here too, and only the names stay in the weeks. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
/** The nightly job, which has the key with full access. */
create function pg_temp.be_the_job() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role": "service_role"}', true), set_config('role', 'service_role', true);
$$;
create function pg_temp.save(slug text) returns boolean language sql as $$
  select public.save_receptapi_recipe(slug, 'Exempel ' || slug, 'https://www.exempel.se/' || slug, 30, 4, '{}', '[{"original": "2 dl ris", "status": "clear", "item": "ris", "amount": 2, "unit": "dl"}]')
$$;

-- Other tests may have left something from ReceptAPI in the local database.
delete from public.recipes where receptapi_slug is not null;
update private.receptapi set is_on = false, day = '-infinity', calls = 0, busy_until = null, refused_status = null, removals_checked_at = null;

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

-- When the job asks.
select pg_temp.be_the_job();
select is(public.claim_receptapi_removals(), '{"status": "done"}', 'BR-11-A utan sparade recept från ReceptAPI görs inget anrop');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select ok(pg_temp.save('gryta') and pg_temp.save('soppa'), 'Bo har två recept');
insert into public.week_recipes (week, recipe_id) select '2026-W53', id from public.recipes where receptapi_slug = 'gryta';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select * from public.receptapi_removals_check()', 'BR-11-A den som inte har något från ReceptAPI får inget veta om kontrollen');
select ok(pg_temp.save('gryta') and pg_temp.save('soppa') and pg_temp.save('gammal'), 'Anna har tre recept');
select lives_ok($$select public.save_recipe('Egen gryta', 'https://www.exempel.se/egen', 20, 2, '[{"original": "ris", "status": "clear", "item": "ris"}]')$$, 'och ett från en länk');
insert into public.week_recipes (week, recipe_id) select week, id from public.recipes, unnest(array['2026-W53', '2027-W01']) as week where receptapi_slug = 'gryta';
insert into public.week_recipes (week, recipe_id) select '2026-W53', id from public.recipes where source_url = 'https://www.exempel.se/egen' or receptapi_slug = 'soppa';
insert into public.saved_recipes (recipe_id) select id from public.recipes where receptapi_slug = 'gryta';
select results_eq('select * from public.receptapi_removals_check()', array[null::timestamptz], 'BR-11-A innan jobbet har lyckats finns ingen tid att visa');

reset role;
update public.recipes set added_at = '2026-01-05 12:00Z' where receptapi_slug = 'gammal' or (receptapi_slug = 'gryta' and household_id = 'aaaaaaaa-0000-0000-0000-000000000000');
select pg_temp.be_the_job();
select is(public.claim_receptapi_removals(), '{"status": "free", "since": "2026-01-05"}', 'BR-11-A även när källan är avstängd frågar jobbet om det som är sparat, från det äldsta receptet som är kvar');
reset role;
select is_empty($$select * from public.recipes where receptapi_slug = 'gammal'$$, 'BR-11-A jobbet raderar det som ingen har valt och som är äldre än 30 dagar');
select results_eq('select calls from private.receptapi', array[1], 'BR-11-A anropet räknas');
select pg_temp.be_the_job();
select is(public.claim_receptapi_removals(), '{"status": "busy"}', 'BR-11-A bara ett besök i taget');
select lives_ok('select public.release_receptapi()', 'BR-11-A ett misslyckat försök släpper nästa');
select is(public.claim_receptapi_removals() ->> 'status', 'free', 'BR-11-A efter ett misslyckat försök görs ett nytt');

-- What is deleted.
select is(public.remove_receptapi_recipes(array['gryta', 'finns-inte']), 2, 'BR-11-A receptet raderas i alla hushåll');
select is(public.claim_receptapi_removals(), '{"status": "done"}', 'BR-11-A efter ett lyckat försök väntar jobbet');
reset role;
select is_empty($$select * from public.recipes where receptapi_slug = 'gryta'$$, 'BR-11-A receptet är borta');
select is_empty('select * from public.recipe_ingredients where recipe_id not in (select id from public.recipes)', 'BR-11-A raderna är borta');
select ok((select busy_until is null from private.receptapi), 'BR-11-A nästa får fråga');

update private.receptapi set removals_checked_at = now() - interval '5 days';
select pg_temp.be_the_job();
select is(public.claim_receptapi_removals(), '{"status": "done"}', 'BR-11-A jobbet frågar inte varje natt');
reset role;
update private.receptapi set removals_checked_at = now() - interval '5 days 13 hours';
select pg_temp.be_the_job();
select is(public.claim_receptapi_removals() ->> 'status', 'free', 'BR-11-A det går aldrig mer än en vecka, vilken tid jobbet än startade');
select lives_ok('select public.release_receptapi()', 'nästa får fråga');
reset role;
update private.receptapi set removals_checked_at = '2026-06-15 04:23Z';
select pg_temp.be_the_job();
select is(public.claim_receptapi_removals(), '{"status": "free", "since": "2026-06-08"}', 'BR-11-A en vecka senare frågar jobbet igen, med en veckas marginal');
select lives_ok('select public.release_receptapi(is_used_up => true)', 'ReceptAPI kan säga att gränsen är nådd');
select is(public.claim_receptapi_removals(), '{"status": "usedUp"}', 'BR-11-A då frågar jobbet inte mer i dag');
select lives_ok('select public.release_receptapi(refused_status => 429)', 'ReceptAPI kan säga nej');
select is(public.claim_receptapi_removals(), '{"status": "refused"}', 'BR-11-A efter ett nekande görs inget nytt försök');

-- The weeks.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select week, title from public.removed_recipes order by week', $$values ('2026-W53', 'Exempel gryta'), ('2027-W01', 'Exempel gryta')$$, 'BR-11-A namnet finns kvar i varje vecka');
select results_eq($$select title from public.week_recipes join public.recipes on id = recipe_id order by title$$, $$values ('Egen gryta'), ('Exempel soppa')$$, 'BR-11-A veckans andra recept är kvar');
select results_eq('select * from public.receptapi_removals_check()', array['2026-06-15 04:23Z'::timestamptz], 'BR-11-A appen får veta när jobbet senast lyckades');
select throws_ok(query, '42501', null, 'BR-8-C en medlem kan inte: ' || query) from unnest(array[
  $$insert into public.removed_recipes (household_id, week, title) values ('aaaaaaaa-0000-0000-0000-000000000000', '2026-W53', 'X')$$,
  $$update public.removed_recipes set title = 'X'$$, 'delete from public.removed_recipes',
  'select public.claim_receptapi_removals()', $$select public.remove_receptapi_recipes('{soppa}')$$, 'select private.remove_everything_from_receptapi()']) as query;

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select results_eq('select household_id, week from public.removed_recipes', $$values ('bbbbbbbb-0000-0000-0000-000000000000'::uuid, '2026-W53')$$, 'BR-8-C ett annat hushåll ser bara sina egna veckor');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.removed_recipes', 'BR-8-C ett konto utan hushåll ser inga namn');
select is_empty('select * from public.receptapi_removals_check()', 'BR-8-C ett konto utan hushåll får inget veta om kontrollen');
select throws_ok(query, '42501', null, 'BR-8-C ett konto utan hushåll kan inte: ' || query) from unnest(array[
  'select public.claim_receptapi_removals()', $$select public.remove_receptapi_recipes('{soppa}')$$, 'select public.release_receptapi()']) as query;

select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query) from unnest(array[
  'select * from public.removed_recipes', 'select * from public.receptapi_removals_check()',
  'select public.claim_receptapi_removals()', $$select public.remove_receptapi_recipes('{soppa}')$$, 'select public.release_receptapi()']) as query;

-- The day the key ends.
reset role;
update private.receptapi set is_on = true;
create temporary table others as select id from public.recipes where receptapi_slug is null;
select is(private.remove_everything_from_receptapi(), 2, 'R-receptapi allt från ReceptAPI går att radera, i alla hushåll');
select is_empty('select * from public.recipes where receptapi_slug is not null', 'R-receptapi inget är kvar därifrån');
select set_eq('select id from public.recipes', 'select id from others', 'R-receptapi startpaketet och hushållens egna recept är kvar');
select results_eq('select is_on from private.receptapi', array[false], 'R-receptapi källan är avstängd, så att inget nytt hämtas');
select isnt_empty($$select * from public.removed_recipes where title = 'Exempel soppa'$$, 'R-receptapi namnet finns kvar i veckan');

select * from finish();
rollback;
