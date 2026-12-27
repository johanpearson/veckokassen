-- BR-19-B and BR-19-C: leaving a household, taking someone out of it and choosing another owner. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create temp table codes (name text primary key, invite jsonb);
grant all on codes to authenticated;
create function pg_temp.code(name text) returns text language sql as $$ select invite ->> 'code' from codes where codes.name = code.name $$;
create function pg_temp.told(id text) returns bigint language sql security definer as $$
  select count(*) from realtime.messages where topic = told.id and event = 'members' and private
$$;

-- Anna owns household a, where Adam, Ali and a child also live. Bo owns household b, where Bea also lives.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'adam@example.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'ali@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'bea@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id) values
  ('aaaaaaaa-0000-0000-0000-000000000000'),
  ('bbbbbbbb-0000-0000-0000-000000000000');
insert into public.members (id, household_id, user_id, age_group, portion_factor, is_owner) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1, true),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a2', 'adult', 1, false),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a3', 'adult', 1, false),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000000', null, 'child_4_9', 0.7, false),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1, true),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000b2', 'adult', 1, false);

-- Something in every kind of table, since all of it must go with the household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into codes select name, public.create_invite() from unnest(array['before removal', 'revoked by hand']) as name;
select public.save_own_recipe('cccccccc-0000-0000-0000-000000000000', 'Soppa', 20, 2, null, '[{"original": "salt", "status": "clear", "item": "salt", "amount": null, "unit": null}]');
insert into public.week_recipes (week, recipe_id) values ('2026-W53', 'cccccccc-0000-0000-0000-000000000000');
insert into public.checked_items (week, item, quantity) values ('2026-W53', 'salt', '');
insert into public.own_items (id, text) values ('dddddddd-0000-0000-0000-000000000000', '2 kaffe');
select public.change_week_plan('2026-W53', '{"adults": 3}');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', 'test-1', 'ICA Exempel', true);
insert into public.week_stores (week, chain, store_id) values ('2026-W53', 'ica', 'test-1');
insert into public.corrected_prices (ware, chain, store_id, kronor) values ('salt', 'ica', 'test-1', 12);

-- Someone who is not the owner.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select is(public.remove_member('aaaaaaaa-0000-0000-0000-000000000003'), false, 'BR-19-B en medlem som inte är ägare kan inte ta bort andra');
select is(public.remove_member('aaaaaaaa-0000-0000-0000-000000000001'), false, 'BR-19-B en medlem kan inte ta bort ägaren');
select is(public.make_owner('aaaaaaaa-0000-0000-0000-000000000002'), false, 'BR-19-C en medlem kan inte göra sig själv till ägare');
select is_empty('delete from public.members where user_id is not null returning id', 'BR-19-B ingen kan ta bort någon vid sidan av funktionen');

-- The owner of another household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is(public.remove_member('aaaaaaaa-0000-0000-0000-000000000003'), false, 'BR-19-B ingen kan ta bort någon ur ett annat hushåll');
select is(public.make_owner('aaaaaaaa-0000-0000-0000-000000000003'), false, 'BR-19-C ingen kan byta ägare i ett annat hushåll');
select results_eq('select id from public.members where is_owner', $$values ('bbbbbbbb-0000-0000-0000-000000000001'::uuid)$$, 'BR-19-C efter ett nekat byte är ägaren kvar');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is(public.remove_member('aaaaaaaa-0000-0000-0000-000000000003'), false, 'BR-8-C ett konto utan hushåll tar inte bort någon');
select is(public.make_owner('aaaaaaaa-0000-0000-0000-000000000003'), false, 'BR-8-C ett konto utan hushåll byter ingen ägare');
select is(public.leave_household(true), 'left', 'BR-19-B den som redan har lämnat får samma svar igen');

reset role;
select is((select count(*) from public.members), 6::bigint, 'BR-19-B alla är kvar efter försöken');

-- The owner takes Adam out.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.leave_household(true), 'owner', 'BR-19-C en ägare som inte är ensam måste först göra någon annan till ägare');
select is(public.remove_member('aaaaaaaa-0000-0000-0000-000000000001'), false, 'BR-19-C ägaren kan inte ta bort sig själv');
select is(public.make_owner('aaaaaaaa-0000-0000-0000-000000000004'), false, 'BR-19-C den som saknar konto kan inte bli ägare');
select is(public.remove_member('aaaaaaaa-0000-0000-0000-000000000002'), true, 'BR-19-B ägaren tar bort en medlem');
select is(public.remove_member('aaaaaaaa-0000-0000-0000-000000000004'), true, 'BR-19-B ägaren tar bort någon utan konto');
select is(pg_temp.told('00000000-0000-0000-0000-0000000000a2'), 1::bigint, 'BR-19-B den borttagnas mobil får veta det');

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select is_empty('select id from public.households', 'BR-19-B den borttagna ser inte hushållet');
select is_empty('select id from public.members', 'BR-19-B den borttagna ser inga medlemmar');
select is_empty('select id from public.recipes where household_id is not null', 'BR-19-B den borttagna ser inga av hushållets recept');
select is_empty('select week from public.week_recipes union all select week from public.checked_items union all select week from public.week_plans union all select text from public.own_items', 'BR-19-B den borttagna ser inga veckor eller listor');
select is(public.accept_invite(pg_temp.code('before removal')), 'revoked', 'BR-19-B den borttagna kommer inte tillbaka med en inbjudan från förut');

-- The owner hands over and leaves.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(public.make_owner('aaaaaaaa-0000-0000-0000-000000000003'), true, 'BR-19-C ägaren gör någon annan till ägare');
select results_eq('select id from public.members where is_owner', $$values ('aaaaaaaa-0000-0000-0000-000000000003'::uuid)$$, 'BR-19-C då finns bara den nya ägaren');
select is(public.remove_member('aaaaaaaa-0000-0000-0000-000000000003'), false, 'BR-19-C den förra ägaren kan inte ta bort andra');
insert into codes select 'before leaving', public.create_invite();
select is(public.leave_household(false), 'left', 'BR-19-B den förra ägaren lämnar');
select is_empty('select id from public.households', 'BR-19-B den som har lämnat ser inte hushållet');
select is(public.accept_invite(pg_temp.code('before leaving')), 'revoked', 'BR-19-B den som har lämnat kommer inte tillbaka med sin egen inbjudan');

-- Ali is alone, and has not been told that everything goes.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a3');
select isnt_empty('select id from public.recipes where household_id is not null', 'BR-19-B hushållets recept är kvar när någon har lämnat');
select is(public.leave_household(false), 'last', 'BR-19-C den sista lämnar inte utan att veta att hushållet raderas');
select isnt_empty('select id from public.households', 'BR-19-C då är hushållet kvar');
select is(public.leave_household(true), 'left', 'BR-19-C den sista lämnar');

reset role;
select is_empty($$select 1 from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, 'BR-19-C då är hushållet raderat');
select is_empty($$select 1 from public.recipes where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, 'BR-19-C hushållets recept är raderade');
select is((select count(*) from public.week_recipes) + (select count(*) from public.week_plans) + (select count(*) from public.checked_items)
  + (select count(*) from public.week_stores) + (select count(*) from public.corrected_prices) + (select count(*) from public.own_items), 0::bigint, 'BR-19-C veckor, listor och butiker är raderade');
select is((select count(*) from public.members), 2::bigint, 'BR-19-C det andra hushållet är orört');

-- A member's account goes, and the household stays.
delete from auth.users where id = '00000000-0000-0000-0000-0000000000b2';
select results_eq('select id from public.members', $$values ('bbbbbbbb-0000-0000-0000-000000000001'::uuid)$$, 'BR-19-C ett raderat konto försvinner ur hushållet');

select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok('select public.leave_household(true)', '42501', null, 'BR-8-C en utloggad lämnar inget');
select throws_ok($$select public.remove_member('bbbbbbbb-0000-0000-0000-000000000001')$$, '42501', null, 'BR-8-C en utloggad tar inte bort någon');
select throws_ok($$select public.make_owner('bbbbbbbb-0000-0000-0000-000000000001')$$, '42501', null, 'BR-8-C en utloggad byter ingen ägare');

select * from finish();
rollback;
