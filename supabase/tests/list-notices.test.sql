-- BR-22: who may send a notice about the list, and whose phones get it. BR-8-C: no member can read the address of somebody else's phone. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
/** The edge function meddela-listan, which has the key with full access. */
create function pg_temp.be_the_function() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role": "service_role"}', true), set_config('role', 'service_role', true);
$$;
create function pg_temp.save_phone(name text, wants_offers boolean, wants_list boolean) returns boolean language sql as $$
  select public.save_my_notice_choices(wants_offers, wants_list);
  select public.save_my_phone('https://fcm.googleapis.com/' || name, repeat('p', 87), repeat('a', 22));
$$;
create temp table approved (name text primary key, notice jsonb);
grant all on approved to authenticated, service_role;
create function pg_temp.phones(name text) returns table (phone text) language sql as $$
  select split_part(endpoint, '/', 4) from public.phones_for_list_notice((select (notice ->> 'id')::uuid from approved where approved.name = phones.name)) order by 1;
$$;

-- Other tests may have left these in the local database.
delete from public.phones;

-- Anna, Ali, Adam and a child live in household a, Bo in household b, and Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'ali@example.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'adam@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (id, household_id, user_id, age_group, portion_factor, is_owner, name) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1, true, 'Anna'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a2', 'adult', 1, false, null),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a3', 'adult', 1, false, 'Adam'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000000', null, 'child_4_9', 0.7, false, null),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1, true, 'Bo');

-- The two choices of each person.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.lists (id, name) values ('dddddddd-0000-0000-0000-00000000000a', 'Apoteket');
select ok(pg_temp.save_phone('anna', true, true), 'BR-22-D en person kan ha båda sorterna');
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select ok(pg_temp.save_phone('ali', false, true), 'BR-22-D en person kan ha bara listan');
select results_eq($$select wants_offers, wants_list from public.members where user_id = auth.uid()$$, $$values (false, true)$$, 'BR-22-D personen ser sina egna val');
select throws_ok($$update public.members set wants_list = true$$, '42501', null, 'bara funktionen ändrar valen, så ingen ändrar någon annans');
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a3');
select results_eq($$select wants_offers, wants_list from public.members where user_id = auth.uid()$$, $$values (false, false)$$, 'BR-22-D båda är avstängda från början, och den andras val ändrar inget');
select ok(pg_temp.save_phone('adam', true, false), 'BR-22-D en person kan ha bara nedsatta varor');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.lists (id, name) values ('dddddddd-0000-0000-0000-00000000000b', 'Bos lista');
select ok(pg_temp.save_phone('bo', true, true), 'det andra hushållet har sina egna');
select pg_temp.be_the_function();
select set_eq($$select split_part(endpoint, '/', 4) from public.phones_to_tell()$$, array['adam', 'anna', 'bo'], 'BR-22-D den som bara vill veta om listan får inget om nedsatta varor');

-- Who can be reached. Yes or no, never how many phones or their addresses.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select * from public.who_hears_of_list() order by 1', $$values ('aaaaaaaa-0000-0000-0000-000000000002'::uuid, true), ('aaaaaaaa-0000-0000-0000-000000000003', false)$$, 'BR-22-D ja eller nej för de andra med konto, inte barnet och inte personen själv');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.who_hears_of_list()', 'BR-8-C ett annat hushåll får noll rader');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.who_hears_of_list()', 'BR-8-C och ett konto utan hushåll också');

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select public.save_my_notice_choices(false, false);
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select * from public.who_hears_of_list() where hears', $$select null::uuid, true where false$$, 'BR-22-D den som har slagit av går inte att nå, även om mobilen är kvar');
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select public.save_my_notice_choices(false, true);

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a3');
select public.save_my_notice_choices(wants_list => true);
select results_eq($$select wants_offers, wants_list from public.members where user_id = auth.uid()$$, $$values (true, true)$$, 'BR-22-D att ändra det ena valet rör inte det andra');
select public.save_my_notice_choices(wants_list => false);

-- What may be sent.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into approved values ('everyone', public.claim_list_notice(null, null)), ('ali', public.claim_list_notice('dddddddd-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000002'));
select results_eq($$select notice ->> 'from', notice ->> 'list' from approved order by name$$, $$values ('Anna', 'Apoteket'), ('Anna', null)$$, 'BR-22-B avsändarens och listans namn kommer från databasen');
select is(public.claim_list_notice(list_id, member_id), '{"problem": "unknown"}', 'BR-22-B går inte att skicka: ' || what)
  from (values
    ('till sig själv', null::uuid, 'aaaaaaaa-0000-0000-0000-000000000001'::uuid),
    ('till ett barn utan konto', null, 'aaaaaaaa-0000-0000-0000-000000000004'),
    ('till ett annat hushåll', null, 'bbbbbbbb-0000-0000-0000-000000000001'),
    ('om ett annat hushålls lista', 'dddddddd-0000-0000-0000-00000000000b', null)
  ) as refused (what, list_id, member_id);
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
insert into approved values ('from ali', public.claim_list_notice(null, null));
select is((select notice ->> 'from' from approved where name = 'from ali'), null, 'BR-22-B den som inte har något namn kan skicka ändå');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into approved values ('from bo', public.claim_list_notice(null, null));

-- Whose phones get it.
select pg_temp.be_the_function();
select results_eq($$select * from pg_temp.phones('everyone')$$, array['ali'], 'BR-22-B alla andra som har slagit på listan, men inte avsändaren');
select results_eq($$select * from pg_temp.phones('ali')$$, array['ali'], 'BR-22-B eller bara den valda');
select results_eq($$select * from pg_temp.phones('from ali')$$, array['anna'], 'BR-22-B avsändarens andra mobiler får inget');
select is_empty($$select * from pg_temp.phones('from bo')$$, 'BR-8-C ett annat hushålls mobiler är aldrig med');
select is_empty($$select * from public.phones_for_list_notice(gen_random_uuid())$$, 'BR-22-B utan ett godkänt utskick blir det inga mobiler');
select results_eq($$select member_id, p256dh, auth from public.phones_for_list_notice((select (notice ->> 'id')::uuid from approved where name = 'ali'))$$, $$values ('aaaaaaaa-0000-0000-0000-000000000002'::uuid, repeat('p', 87), repeat('a', 22))$$, 'BR-22-B medlemmen och mobilens nycklar följer med');

-- The limit.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from generate_series(1, 7) where public.claim_list_notice(null, null) ? 'id'), 7, 'BR-22-E ett hushåll kan skicka tio gånger i timmen');
select is(public.claim_list_notice(null, null), '{"problem": "tooMany"}', 'BR-22-E men inte elva');
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select is(public.claim_list_notice(null, null), '{"problem": "tooMany"}', 'BR-22-E gränsen gäller hela hushållet');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select ok(public.claim_list_notice(null, null) ? 'id', 'BR-22-E men inte andra hushåll');
reset role;
update private.list_notices set approved_at = now() - interval '61 minutes' where household_id = 'aaaaaaaa-0000-0000-0000-000000000000';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select ok(public.claim_list_notice(null, null) ? 'id', 'BR-22-E efter en timme går det igen');
reset role;
select is((select count(*)::int from private.list_notices where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'), 1, 'gamla utskick sparas inte');

-- Nobody but the function.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is(public.claim_list_notice(null, null), '{"problem": "unknown"}', 'BR-8-C ett konto utan hushåll kan inte skicka');
select is(pg_temp.save_phone('cleo', false, true), null, 'BR-8-C och inte slå på');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select throws_ok(query, '42501', null, 'BR-8-C en medlem kan inte läsa andras mobiler: ' || query)
  from unnest(array[$$select * from public.phones_for_list_notice((select (notice ->> 'id')::uuid from approved where name = 'everyone'))$$, 'select * from private.list_notices']) as query;
select set_eq($$select split_part(endpoint, '/', 4) from public.phones$$, array['anna'], 'BR-8-C bara de egna syns');
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query)
  from unnest(array['select public.claim_list_notice(null, null)', 'select * from public.who_hears_of_list()', 'select * from public.phones_for_list_notice(gen_random_uuid())', $$select public.save_my_phone('x', 'x', 'x')$$]) as query;

reset role;
select * from finish();
rollback;
