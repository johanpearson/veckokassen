-- BR-11: recipes from ReceptAPI. BR-8-C: what a household has chosen stays there. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.save(slug text, url text default null) returns boolean language sql as $$
  select public.save_receptapi_recipe(slug, 'Exempel ' || slug, coalesce(url, 'https://www.exempel.se/' || slug), 30, 4, array['mjölk'],
    '[{"original": "2\u00a0dl ris – kokt", "status": "clear", "item": "ris", "amount": 2, "unit": "dl"}, {"original": "en näve något", "status": "unsure"}]')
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

-- Off until Johan turns it on.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.receptapi_status(), 'off', 'BR-11-A källan är avstängd från början');
select is(public.claim_receptapi(15), 'off', 'BR-11-A en avstängd källa får inga frågor');
select throws_ok('update private.receptapi set is_on = true', '42501', null, 'BR-11-A ingen medlem kan slå på källan');

-- The calls of a day, and one visit at a time.
reset role;
update private.receptapi set is_on = true, day = (now() at time zone 'utc')::date, calls = 75;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.receptapi_status(), 'free', 'BR-11-A en påslagen källa får frågor');
select throws_ok('select public.claim_receptapi(-15)', '23514', null, 'BR-11-A ingen kan ge tillbaka anrop');
select is(public.claim_receptapi(15), 'free', 'BR-11-A anrop 76 till 90 får göras');
select is(public.receptapi_status(), 'busy', 'BR-11-A bara ett besök i taget');
select is(public.claim_receptapi(1), 'busy', 'BR-11-A bara ett besök i taget');
select lives_ok('select public.release_receptapi()', 'BR-11-A nästa får fråga');
select is(public.receptapi_status(), 'usedUp', 'BR-11-A när dagens anrop är slut vet appen det utan att fråga');
select is(public.claim_receptapi(1), 'usedUp', 'BR-11-A anrop 91 får inte göras');
reset role;
update private.receptapi set day = day - 1, busy_until = now();
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.claim_receptapi(15), 'free', 'BR-11-A nästa dag börjar räkningen om, och ett avbrutet besök spärrar inte för alltid');
select lives_ok('select public.release_receptapi(is_used_up => true)', 'BR-11-A ReceptAPI kan säga att gränsen är nådd');
select is(public.receptapi_status(), 'usedUp', 'BR-11-A då frågar ingen mer i dag');
reset role;
update private.receptapi set day = day - 1;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select lives_ok('select public.release_receptapi(refused_status => 429)', 'BR-11-A ett nekande sparas');
select lives_ok('select public.release_receptapi()', 'BR-11-A nästa svar är inget nekande');
select is(public.claim_receptapi(1), 'refused', 'BR-11-A ett nekande går inte att ta bort från appen');

-- What is saved.
select ok(pg_temp.save('gryta') and pg_temp.save('soppa') and pg_temp.save('lax') and pg_temp.save('paj') and pg_temp.save('ny'), 'BR-11-D ett recept med en osäker rad går att spara, så att det inte hämtas igen');
select results_eq($$select original, status::text from public.recipe_ingredients where recipe_id = (select id from public.recipes where receptapi_slug = 'gryta') order by position$$,
  $$values (U&'2\00a0dl ris – kokt', 'clear'), ('en näve något', 'unsure')$$, 'BR-11-D raderna är sparade precis som de kom');
select is_empty('select * from public.saved_recipes', 'BR-12-A ett hämtat recept hamnar inte i Våra recept');
select ok(not pg_temp.save('gryta'), 'BR-11-A samma recept igen är inget fel, men inte heller nytt');
select results_eq($$select count(*) from public.recipes where receptapi_slug = 'gryta'$$, array[1::bigint], 'BR-11-A samma recept sparas en gång');
select throws_ok($$select pg_temp.save('x', 'http://www.exempel.se')$$, '23514', null, 'BR-11-C länken till källan är säker att visa');
select throws_ok($$insert into public.recipes (household_id, title, minutes, servings, receptapi_slug) values ('aaaaaaaa-0000-0000-0000-000000000000', 'X', 1, 1, 'x')$$, '23514', null, 'BR-11-C ett recept från ReceptAPI har alltid en källa');
select throws_ok($$insert into public.recipes (household_id, title, source_url, minutes, servings, receptapi_slug) values ('bbbbbbbb-0000-0000-0000-000000000000', 'X', 'https://x.se', 1, 1, 'x')$$, '42501', null, 'BR-8-C det går inte att spara åt det andra hushållet');

-- The same page from a link is another recipe, since it did not come from ReceptAPI.
select lives_ok($$select public.save_recipe('Egen gryta', 'https://www.exempel.se/gryta', 20, 2, '[{"original": "ris", "status": "clear", "item": "ris"}]')$$, 'BR-11-B en länk går att läsa in fast receptet finns från ReceptAPI');
select lives_ok($$select public.save_recipe('Min gryta', 'https://www.exempel.se/gryta', 20, 2, '[{"original": "ris", "status": "clear", "item": "ris"}]')$$, 'BR-11-B samma länk igen ersätter receptet');
select results_eq($$select title from public.recipes where source_url = 'https://www.exempel.se/gryta' order by title$$, $$values ('Exempel gryta'), ('Min gryta')$$, 'BR-11-B bara det egna ändrades');
select lives_ok($$select public.save_recipe('Länkad', 'https://www.exempel.se/lankad', 20, 2, '[{"original": "ris", "status": "clear", "item": "ris"}]')$$, 'BR-11-B en annan länk går att läsa in');
select ok(not pg_temp.save('lankad'), 'BR-11-A ett recept som redan är inläst är inget fel, men inte heller nytt');
select is_empty($$select * from public.recipes where receptapi_slug = 'lankad'$$, 'BR-11-A det som redan är inläst sparas inte en gång till');

-- Chosen: in a week, with a heart or with notes.
insert into public.week_recipes (week, recipe_id) select '2026-W53', id from public.recipes where receptapi_slug = 'gryta';
insert into public.saved_recipes (recipe_id) select id from public.recipes where receptapi_slug = 'soppa';
insert into public.recipe_notes (recipe_id, text) select id, 'Mer salt' from public.recipes where receptapi_slug = 'lax';

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.recipes where household_id is not null', 'BR-8-C ett annat hushåll ser inte vad som har hämtats');
select is_empty('select * from public.week_recipes', 'BR-8-C ett annat hushåll ser inte vad vi har valt');
select is_empty('select * from public.recipe_ingredients where recipe_id not in (select id from public.recipes where household_id is null)', 'BR-8-C ett annat hushåll ser inte raderna');
select lives_ok($$select pg_temp.save('gryta')$$, 'BR-8-C ett annat hushåll kan spara samma recept, och får inte veta att vi har det');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.recipes', 'BR-8-C ett konto utan hushåll ser inga recept');
select throws_ok(query, '42501', null, 'BR-8-C ett konto utan hushåll kan inte: ' || query) from unnest(array[
  'select public.receptapi_status()', 'select public.claim_receptapi(1)', 'select public.release_receptapi(429)', $$select pg_temp.save('x')$$]) as query;

-- Signed out.
select set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query) from unnest(array[
  'select public.receptapi_status()', 'select public.claim_receptapi(1)', 'select public.release_receptapi(429)', $$select pg_temp.save('x')$$]) as query;

-- What nobody has chosen is deleted after 30 days.
reset role;
update public.recipes set added_at = now() - interval '40 days' where receptapi_slug <> 'ny' or receptapi_slug is null;
select results_eq($$select schedule from cron.job where active and command like '%private.remove_unchosen_recipes(interval ''29 days'')%'$$, $$values ('17 3 * * *')$$, 'BR-11-A städningen körs varje dag');
select lives_ok($$select private.remove_unchosen_recipes(interval '29 days')$$, 'BR-11-A städningen går att köra');
select results_eq($$select receptapi_slug from public.recipes where household_id = 'aaaaaaaa-0000-0000-0000-000000000000' order by receptapi_slug collate "C"$$,
  $$values ('gryta'), ('lax'), ('ny'), ('soppa'), (null), (null)$$, 'BR-11-A bara det som ingen har valt försvinner, och inget eget');
select is_empty($$select * from public.recipes where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, 'BR-11-A att ett annat hushåll har valt receptet räknas inte');
select isnt_empty('select * from public.recipes where household_id is null', 'BR-11-A startpaketet är kvar');
select throws_ok(format('set local role authenticated; select private.remove_unchosen_recipes(interval %L)', '0 days'), '42501', null, 'BR-11-A ingen medlem kan städa');

select * from finish();
rollback;
