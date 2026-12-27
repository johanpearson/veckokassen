-- BR-21-A: whoever runs the app invites new households. BR-21-C: only that account sees the households, and only their names and sizes.
-- Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
-- The codes, so that each account can use what another one was given.
create temp table codes (name text primary key, invite jsonb);
grant all on codes to authenticated;
create function pg_temp.code(name text) returns text language sql as $$ select invite ->> 'code' from codes where codes.name = code.name $$;

-- Anna owns household a and runs the app. Adam lives there too. Bo owns household b. Cleo, Dan and Eva have accounts but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000aa', 'adam@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'dan@example.test'),
  ('00000000-0000-0000-0000-00000000000e', 'eva@example.test');
-- The local database can have households from the web tests.
delete from public.households;
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (household_id, user_id, age_group, portion_factor, is_owner) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1, true),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000aa', 'adult', 1, false),
  ('aaaaaaaa-0000-0000-0000-000000000000', null, 'child_1_3', 0.4, false),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1, true);
insert into private.app_runners (user_id) values ('00000000-0000-0000-0000-00000000000a');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.runs_app(), true, 'BR-21-C den som driver appen får veta det');
select throws_ok('select * from private.app_runners', '42501', null, 'BR-21-C ingen kan läsa eller ändra vem som driver appen');
select is(public.rename_household('  Familjen Ek '), true, 'BR-21-A ägaren byter namn på hushållet');
select results_eq('select name, people from public.households_in_app()', $$values ('Familjen Ek', 3), ('Vårt hushåll', 1)$$, 'BR-21-C den som driver appen ser namn och antal');
select results_eq('select name from public.households', $$values ('Familjen Ek')$$, 'BR-21-C den som driver appen läser inget annat om de andra hushållen');
insert into codes select name, public.create_household_invite() from unnest(array['good', 'revoked', 'old', 'second']) as name;
insert into codes select 'family', public.create_invite();
select matches(pg_temp.code('good'), '^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$', 'BR-21-A koden går att läsa upp');
select results_eq('select distinct expires_at - created_at from public.household_invites', $$values ('7 days'::interval)$$, 'BR-21-A inbjudan gäller i 7 dagar');
select throws_ok('select code_hash from public.household_invites', '42501', null, 'BR-21-A ingen kan läsa kontrollvärdet');
select throws_ok($$insert into public.household_invites (code_hash) values ('x')$$, '42501', null, 'BR-21-A en inbjudan skapas bara av funktionen');
select throws_ok($$update public.household_invites set expires_at = 'infinity'$$, '42501', null, 'BR-21-A en inbjudan går inte att förlänga');
select isnt_empty($$update public.household_invites set revoked_at = now() where id = (select (invite ->> 'id')::uuid from codes where name = 'revoked') returning id$$, 'BR-21-A inbjudan går att återkalla');
select throws_ok('update public.household_invites set revoked_at = null', '42501', null, 'BR-21-A en återkallad inbjudan går inte att öppna igen');
select is(public.create_household(pg_temp.code('good'), 'Ett till'), 'has_household', 'BR-21-A den som redan har ett hushåll får inget till');

-- In the same household, but does not own it or run the app.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000aa');
select is(public.runs_app(), false, 'BR-21-C den som inte driver appen får veta det');
select is(public.rename_household('Kapat'), false, 'BR-21-A bara ägaren byter namn');
select throws_ok($$update public.households set name = 'Kapat'$$, '42501', null, 'BR-21-A ingen byter namn vid sidan av funktionen');
select results_eq('select name from public.households', $$values ('Familjen Ek')$$, 'BR-21-A medlemmarna ser namnet');
select throws_ok('select * from public.households_in_app()', '42501', null, 'BR-21-C en medlem kan inte läsa vilka hushåll som finns');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is(public.runs_app(), false, 'BR-21-C ägaren av ett annat hushåll driver inte appen');
select throws_ok('select * from public.households_in_app()', '42501', null, 'BR-21-C ett annat hushåll kan inte läsa vilka hushåll som finns');
select throws_ok('select public.create_household_invite()', '42501', null, 'BR-21-A ett annat hushåll kan inte bjuda in nya hushåll');
select is_empty('select id from public.household_invites', 'BR-21-A ett annat hushåll ser inga av inbjudningarna');
select is_empty('update public.household_invites set revoked_at = now() returning id', 'BR-21-A ett annat hushåll kan inte återkalla dem');

-- Seen without row rules: the code itself is stored nowhere.
reset role;
select is_empty($$select 1 from public.household_invites, codes where household_invites::text ilike '%' || (invite ->> 'code') || '%' or household_invites::text ilike '%' || replace(invite ->> 'code', '-', '') || '%'$$, 'BR-21-A databasen sparar inte koden');
update public.household_invites set expires_at = now() where id = (select (invite ->> 'id')::uuid from codes where name = 'old');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select throws_ok('select public.create_household_invite()', '42501', null, 'BR-21-A ett konto utan hushåll kan inte bjuda in');
select is(public.rename_household('Inget'), false, 'BR-21-A ett konto utan hushåll har inget att byta namn på');
select is(public.create_household(pg_temp.code('family'), 'Familjen Al'), 'unknown', 'BR-21-A en vanlig inbjudan ger inget nytt hushåll');
select is(public.create_household(pg_temp.code('revoked'), 'Familjen Al'), 'revoked', 'BR-21-A en återkallad inbjudan stoppas');
select is(public.create_household(pg_temp.code('old'), 'Familjen Al'), 'expired', 'BR-21-A en för gammal inbjudan stoppas');
select is(public.accept_invite(pg_temp.code('revoked')), 'revoked', 'BR-21-A även när koden skrivs in får man veta att den är återkallad');
select is(public.accept_invite(pg_temp.code('good')), 'new_household', 'BR-21-A koden till ett nytt hushåll släpper inte in någon i ett som finns');
select throws_ok(format('select public.create_household(%L, %L)', pg_temp.code('good'), '  '), '23502', null, 'BR-21-A hushållet måste ha ett namn');
select is_empty('select id from public.households', 'BR-21-A den som har stoppats har fortfarande inget hushåll');
select is(public.create_household(lower(replace(pg_temp.code('good'), '-', ' ')), ' Familjen Al '), 'created', 'BR-21-A koden ger ett nytt hushåll');
select results_eq('select name from public.households', $$values ('Familjen Al')$$, 'BR-21-A den som har skapat hushållet ser bara sitt eget');
select results_eq('select user_id, is_owner, age_group::text, start_tab::text from public.members', $$values ('00000000-0000-0000-0000-00000000000c'::uuid, true, 'adult', null::text)$$, 'BR-21-A personen är ensam och ägare');
select is(public.create_household(pg_temp.code('good'), 'Familjen Al'), 'created', 'BR-21-A den vars svar försvann får samma svar igen');
select is(public.create_household(pg_temp.code('second'), 'Ett till'), 'has_household', 'BR-21-A en inbjudan till ger inte ett hushåll till');
insert into codes select 'cleos', public.create_invite();
select is(public.runs_app(), false, 'BR-21-C den inbjudna driver inte appen');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000d');
select is(public.create_household(pg_temp.code('good'), 'Familjen Dal'), 'used', 'BR-21-A inbjudan gäller en gång');
select is(public.accept_invite(pg_temp.code('good')), 'used', 'BR-21-A även när koden skrivs in får man veta att den är använd');
select is(public.accept_invite(pg_temp.code('cleos')), 'joined', 'BR-21-A den nya ägaren bjuder in sin familj');
select results_eq('select name from public.households', $$values ('Familjen Al')$$, 'BR-21-A familjen kommer till det nya hushållet');

-- Eva guesses in both ways. The rest of the hour, the right code is stopped as well.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000e');
select is(public.accept_invite('guess ' || try), 'unknown', 'BR-21-A försök ' || try) from generate_series(1, 5) as try;
select is(public.create_household('guess ' || try, 'Familjen Ed'), 'unknown', 'BR-21-A försök ' || try) from generate_series(6, 10) as try;
select is(public.create_household(pg_temp.code('second'), 'Familjen Ed'), 'too_many_tries', 'BR-21-A gränsen gäller båda sorterna tillsammans');
select is(public.accept_invite(pg_temp.code('second')), 'too_many_tries', 'BR-21-A gränsen gäller även när koden skrivs in');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select name, people from public.households_in_app()', $$values ('Familjen Al', 2), ('Familjen Ek', 3), ('Vårt hushåll', 1)$$, 'BR-21-C det nya hushållet syns för den som driver appen');
select is_empty('update public.household_invites set revoked_at = now() where used_at is not null returning id', 'BR-21-A en använd inbjudan går inte att återkalla');

-- A household can be deleted without its invite, which stays used.
reset role;
delete from public.households where name = 'Familjen Al';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is(public.create_household(pg_temp.code('good'), 'Igen'), 'used', 'BR-21-A inbjudan går inte att använda igen när hushållet är raderat');

-- Whoever runs the app has left the household.
reset role;
delete from public.members where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.runs_app(), false, 'BR-8-C utan hushåll går det inte att driva appen');
select throws_ok('select * from public.households_in_app()', '42501', null, 'BR-8-C utan hushåll syns inga hushåll');
select throws_ok('select public.create_household_invite()', '42501', null, 'BR-8-C utan hushåll går det inte att bjuda in');
select is_empty('select id from public.household_invites', 'BR-8-C utan hushåll syns inga inbjudningar');

-- Signed out.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok(call, '42501', null, 'BR-21-A en utloggad kan inte köra ' || call) from unnest(array[
  'select public.runs_app()', 'select * from public.households_in_app()', 'select public.create_household_invite()',
  $$select public.create_household('00000-00000', 'x')$$, $$select public.rename_household('x')$$, 'select id from public.household_invites']) as call;

select * from finish();
rollback;
