-- BR-7: what is in the basket. BR-8-C: it stays in the household. Everything here is rolled back.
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
select lives_ok($$insert into public.checked_items (week, item, quantity) values ('2026-W53', 'potatis', '1 kg')$$, 'BR-7 en vara bockas av');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select * from public.checked_items', 'BR-8-C en medlem ser inte vad det andra hushållet har bockat av');
select lives_ok($$insert into public.checked_items (week, item, quantity) values ('2026-W53', 'potatis', '600 g'), ('2026-W53', 'salt', ''), ('2027-W01', 'potatis', '600 g')$$,
  'BR-7 samma vara bockas av i två veckor, och i två hushåll, även utan mängd');
select lives_ok($$insert into public.checked_items (week, item, quantity) values ('2026-W53', 'potatis', '2 kg')
  on conflict (household_id, week, item) do update set week = excluded.week, item = excluded.item, quantity = excluded.quantity$$, 'BR-7 en vara bockas av igen när mängden har ändrats');
select results_eq($$insert into public.checked_items (week, item, quantity) values ('2027-W01', 'ris', '1 kg') returning at_home$$, 'values (false)', 'SYN-4-A en vara är inte hemma om ingen har sagt det');
select results_eq($$insert into public.checked_items (week, item, quantity, at_home) values ('2027-W01', 'ris', '1 kg', true)
  on conflict (household_id, week, item) do update set quantity = excluded.quantity, at_home = excluded.at_home returning at_home$$, 'values (true)', 'SYN-4-A en vara markeras som hemma, även när den redan är avbockad');
select throws_ok($$insert into public.checked_items (week, item, quantity, at_home) values ('2027-W01', 'pasta', '', null)$$, '23502', null, 'SYN-4-A en vara är hemma eller inte');
select throws_ok($$insert into public.checked_items (household_id, week, item, quantity) values ('bbbbbbbb-0000-0000-0000-000000000000', '2026-W53', 'salt', '')$$,
  '42501', null, 'BR-8-C det går inte att bocka av i det andra hushållets lista');
select throws_ok($$update public.checked_items set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  '42501', null, 'BR-8-C en avbockning går inte att ge till det andra hushållet');
select throws_ok($$insert into public.checked_items (week, item, quantity) values ('2026-W54', 'salt', '')$$, '23514', null, 'BR-7 veckan 2026-W54 finns inte');
select throws_ok($$insert into public.checked_items (week, item, quantity) values ('2026-W53', ' ', '')$$, '23514', null, 'BR-7 en vara har ett namn');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select week, item, quantity, at_home from public.checked_items order by 1, 2',
  $$values ('2026-W53', 'potatis', '2 kg', false), ('2026-W53', 'salt', '', false), ('2027-W01', 'potatis', '600 g', false), ('2027-W01', 'ris', '1 kg', true)$$,
  'BR-8, SYN-4-A den andra i hushållet ser samma avbockningar och vad som finns hemma');
select isnt_empty($$delete from public.checked_items where week = '2026-W53' and item = 'salt' returning 1$$, 'BR-8 den andra i hushållet tar bort en avbockning');
-- Without "where" only the rules themselves apply. The last test shows that household b was left alone.
select lives_ok($$update public.checked_items set quantity = 'ändrad'$$, 'BR-8-C ändra utan villkor är tillåtet');
select lives_ok('delete from public.checked_items', 'BR-8-C ta bort utan villkor är tillåtet');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.checked_items', 'BR-8-C ett konto utan hushåll ser inga avbockningar');
select throws_ok($$insert into public.checked_items (week, item, quantity) values ('2026-W53', 'salt', '')$$,
  '42501', null, 'BR-8-C ett konto utan hushåll kan inte bocka av');

-- Signed out.
select set_config('role', 'anon', true);
select throws_ok('select * from public.checked_items', '42501', null, 'BR-8-C en utloggad kan inte läsa avbockningarna');
select throws_ok($$insert into public.checked_items (week, item, quantity) values ('2026-W53', 'salt', '')$$,
  '42501', null, 'BR-8-C en utloggad kan inte bocka av');

-- Seen without row rules.
reset role;
select results_eq($$select household_id::text, quantity from public.checked_items where household_id in ('aaaaaaaa-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000')$$,
  $$values ('bbbbbbbb-0000-0000-0000-000000000000', '1 kg')$$, 'BR-8-C det andra hushållets avbockningar är orörda');

select * from finish();
rollback;
