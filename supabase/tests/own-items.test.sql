-- BR-16: what the household writes on its list. BR-8-C: it stays in the household. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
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

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.lists (id, name) values ('11111111-0000-0000-0000-000000000000', 'Apoteket');
select lives_ok($$insert into public.own_items (id, text) values ('22222222-0000-0000-0000-000000000000', '2 kaffe')$$, 'BR-16-A en egen vara sparas');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select * from public.own_items', 'BR-8-C en medlem ser inte det andra hushållets egna varor');
select is_empty('select * from public.lists', 'BR-8-C en medlem ser inte det andra hushållets listor');
select lives_ok($$insert into public.own_items (id, text) values ('22222222-0000-0000-0000-000000000000', 'tvål')$$, 'BR-8-C ett id i det andra hushållet är inte upptaget');
select lives_ok($$insert into public.own_items (id, text, place, marked_on) values ('22222222-0000-0000-0000-000000000000', 'tvål', 'basket', '2026-12-28')
  on conflict (household_id, id) do update set id = excluded.id, text = excluded.text, place = excluded.place, marked_on = excluded.marked_on$$, 'BR-16-A samma vara som skickas igen blir inte dubbel');
select throws_ok($$insert into public.own_items (id, text) values (gen_random_uuid(), ' ')$$, '23514', null, 'BR-16-A en vara har ett namn');
select throws_ok($$insert into public.own_items (id, text) values (gen_random_uuid(), repeat('a', 201))$$, '23514', null, 'BR-16-A en vara är ingen uppsats');
select throws_ok($$insert into public.own_items (id, text, place) values (gen_random_uuid(), 'tvål', 'basket')$$, '23514', null, 'BR-16-B en avbockad vara har en dag');
select throws_ok($$insert into public.own_items (id, text, list_id) values (gen_random_uuid(), 'tvål', '11111111-0000-0000-0000-000000000000')$$, '23503', null, 'BR-8-C en vara kan inte läggas på det andra hushållets lista');
select throws_ok($$insert into public.own_items (household_id, id, text) values ('bbbbbbbb-0000-0000-0000-000000000000', gen_random_uuid(), 'tvål')$$, '42501', null, 'BR-8-C det går inte att skriva på det andra hushållets lista');
select throws_ok($$insert into public.lists (household_id, id, name) values ('bbbbbbbb-0000-0000-0000-000000000000', gen_random_uuid(), 'Min')$$, '42501', null, 'BR-8-C det går inte att skapa en lista åt det andra hushållet');
select throws_ok($$update public.own_items set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, '42501', null, 'BR-8-C en vara går inte att ge till det andra hushållet');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select text, place, marked_on from public.own_items', $$values ('tvål', 'basket', '2026-12-28'::date)$$, 'BR-16-A den andra i hushållet ser varan');
select lives_ok($$insert into public.checked_items (week, item, quantity, is_removed) values ('2026-W53', 'citron', '2 st', true)$$, 'BR-16-E en receptvara tas bort för veckan');
-- Without "where" only the rules themselves apply. The last tests show that household b was left alone.
select lives_ok($$update public.own_items set text = 'ändrad'$$, 'BR-8-C ändra utan villkor är tillåtet');
select lives_ok('delete from public.own_items', 'BR-8-C ta bort utan villkor är tillåtet');
insert into public.lists (id, name) values ('33333333-0000-0000-0000-000000000000', 'Bygg');
insert into public.own_items (id, list_id, text) values (gen_random_uuid(), '33333333-0000-0000-0000-000000000000', 'skruv');
insert into public.own_items (id, text) values (gen_random_uuid(), 'mjölk');
select lives_ok($$update public.lists set name = 'ändrad'$$, 'BR-8-C ändra listor utan villkor är tillåtet');
select lives_ok('delete from public.lists', 'BR-8-C ta bort listor utan villkor är tillåtet');
select results_eq('select text from public.own_items', $$values ('mjölk')$$, 'BR-16-D varorna försvinner med listan, men inte de på Mat');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.own_items', 'BR-8-C ett konto utan hushåll ser inga egna varor');
select is_empty('select * from public.lists', 'BR-8-C ett konto utan hushåll ser inga listor');
select throws_ok($$insert into public.own_items (id, text) values (gen_random_uuid(), 'tvål')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte skriva en vara');
select throws_ok($$insert into public.lists (id, name) values (gen_random_uuid(), 'Min')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte skapa en lista');

-- Signed out.
select set_config('role', 'anon', true);
select throws_ok('select * from public.own_items', '42501', null, 'BR-8-C en utloggad kan inte läsa egna varor');
select throws_ok('select * from public.lists', '42501', null, 'BR-8-C en utloggad kan inte läsa listor');

-- Seen without row rules.
reset role;
select results_eq($$select text from public.own_items where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values ('2 kaffe')$$, 'BR-8-C det andra hushållets varor är orörda');
select results_eq($$select name from public.lists where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values ('Apoteket')$$, 'BR-8-C det andra hushållets listor är orörda');

insert into public.own_items (household_id, id, text, place, marked_on) values
  ('bbbbbbbb-0000-0000-0000-000000000000', gen_random_uuid(), 'gammal', 'basket', current_date - 8),
  ('bbbbbbbb-0000-0000-0000-000000000000', gen_random_uuid(), 'i går', 'basket', current_date - 1);
do $$ begin execute (select command from cron.job where active and jobname = 'radera-avbockade-egna-varor'); end $$;
select results_eq($$select text from public.own_items where household_id = 'bbbbbbbb-0000-0000-0000-000000000000' order by 1$$, $$values ('2 kaffe'), ('i går')$$, 'BR-16-B det som bockades av för länge sedan raderas, men aldrig det som är kvar att köpa');

select * from finish();
rollback;
