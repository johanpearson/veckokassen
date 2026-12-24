-- BR-8-A: joining a household with a code. BR-8-C: nobody else gets in. Everything here is rolled back.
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

-- Anna lives in household a and Bo in household b. Cleo, Dan and Eva have accounts but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'dan@example.test'),
  ('00000000-0000-0000-0000-00000000000e', 'eva@example.test');
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into codes select name, public.create_invite() from unnest(array['good', 'revoked', 'old', 'second']) as name;
select matches(pg_temp.code('good'), '^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$', 'BR-8-A koden går att läsa upp');
select is((select count(distinct invite ->> 'code') from codes), 4::bigint, 'BR-8-A varje inbjudan har sin egen kod');
select results_eq('select distinct expires_at - created_at from public.invites', $$values ('7 days'::interval)$$, 'BR-8-A en inbjudan gäller i 7 dagar');
select throws_ok('select code_hash from public.invites', '42501', null, 'BR-8-C ingen kan läsa kontrollvärdet');
select throws_ok($$insert into public.invites (household_id) values ('aaaaaaaa-0000-0000-0000-000000000000')$$, '42501', null, 'BR-8-C en inbjudan skapas bara av funktionen');
select throws_ok($$update public.invites set expires_at = 'infinity'$$, '42501', null, 'BR-8-C en inbjudan går inte att förlänga');
select isnt_empty($$update public.invites set revoked_at = now() where id = (select (invite ->> 'id')::uuid from codes where name = 'revoked') returning id$$, 'BR-8-A en medlem återkallar en inbjudan');
select throws_ok('update public.invites set revoked_at = null', '42501', null, 'BR-8-A en återkallad inbjudan går inte att öppna igen');
select is(public.accept_invite(pg_temp.code('good')), 'has_household', 'BR-8-A den som redan har ett hushåll stoppas');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select id from public.invites', 'BR-8-C en medlem ser inte det andra hushållets inbjudningar');
select is_empty('update public.invites set revoked_at = now() returning id', 'BR-8-C en medlem kan inte återkalla det andra hushållets inbjudningar');
select is(public.accept_invite(pg_temp.code('good')), 'has_household', 'BR-8-C en medlem byter inte hushåll med en kod');

-- Seen without row rules: the code itself is stored nowhere.
reset role;
select is_empty($$select 1 from public.invites, codes where invites::text ilike '%' || (invite ->> 'code') || '%' or invites::text ilike '%' || replace(invite ->> 'code', '-', '') || '%'$$, 'BR-8-A databasen sparar inte koden');
update public.invites set expires_at = now() where id = (select (invite ->> 'id')::uuid from codes where name = 'old');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select id from public.invites', 'BR-8-C ett konto utan hushåll ser inga inbjudningar');
select throws_ok('select public.create_invite()', '42501', null, 'BR-8-C ett konto utan hushåll kan inte bjuda in');
select is(public.accept_invite(pg_temp.code('revoked')), 'revoked', 'BR-8-A en återkallad inbjudan stoppas');
select is(public.accept_invite(pg_temp.code('old')), 'expired', 'BR-8-A en för gammal inbjudan stoppas');
select is(public.accept_invite(wrong), 'unknown', 'BR-8-A en kod som inte finns stoppas: ' || wrong) from unnest(array['', '00000-00000', 'anna@example.test']) as wrong;
select is_empty('select id from public.households', 'BR-8-C den som har stoppats ser fortfarande inget hushåll');
-- As a person writes it.
select is(public.accept_invite(' ' || replace(replace(replace(lower(pg_temp.code('good')), '-', ' '), '0', 'o'), '1', 'l') || ' '), 'joined', 'BR-8-A koden fungerar med små bokstäver, mellanslag, o för 0 och l för 1');
select results_eq('select id from public.households', $$values ('aaaaaaaa-0000-0000-0000-000000000000'::uuid)$$, 'BR-8-A den som har gått med ser hushållet');
select is((select count(*) from public.members), 2::bigint, 'BR-8-A den som har gått med ser medlemmarna');
select is(public.accept_invite(pg_temp.code('good')), 'joined', 'BR-8-A den vars svar försvann får samma svar igen');
select is(public.accept_invite(pg_temp.code('revoked')), 'has_household', 'BR-8-A den som har gått med kan inte använda en annan inbjudan');
select is_empty('update public.invites set revoked_at = now() where used_at is not null returning id', 'BR-8-A en använd inbjudan går inte att återkalla');
select is_empty('select id from public.members where is_owner', 'BR-8-C den som har gått med är inte ägare');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000d');
select is(public.accept_invite(pg_temp.code('good')), 'used', 'BR-8-A en inbjudan gäller för en person');

-- Eva guesses. The rest of the hour, the right code is stopped as well.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000e');
select is(public.accept_invite('guess ' || try), 'unknown', 'BR-8-A försök ' || try) from generate_series(1, 10) as try;
select is(public.accept_invite(pg_temp.code('second')), 'too_many_tries', 'BR-8-A för många försök stoppas, även med rätt kod');
select throws_ok('select * from private.invite_tries', '42501', null, 'BR-8-C försöken går inte att läsa eller ändra');
reset role;
update private.invite_tries set since = now() - interval '1 hour' where user_id = '00000000-0000-0000-0000-00000000000e';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000e');
select is(public.accept_invite(pg_temp.code('second')), 'joined', 'BR-8-A efter en timme går det att försöka igen');

-- Signed out.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select id from public.invites', '42501', null, 'BR-8-C en utloggad ser inga inbjudningar');
select throws_ok('select public.create_invite()', '42501', null, 'BR-8-C en utloggad kan inte bjuda in');
select throws_ok($$select public.accept_invite('00000-00000')$$, '42501', null, 'BR-8-C en utloggad kan inte gå med');

select * from finish();
rollback;
