-- BR-20-A: what is ticked off is remembered. BR-8-C: it stays in the household. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
-- As the app sends it.
create function pg_temp.bought(item text, kronor numeric, bought_on date default current_date) returns public.purchase language sql as $$
  select row(item, bought_on, 'ica', '42', kronor, false)::public.purchase;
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

-- What the recipes need.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.checked_items (week, item, quantity, purchase) values ('2026-W53', 'potatis', '1 kg', row('potatis', '2026-12-28', 'ica', '42', 24.5, true));
select results_eq('select item, bought_on, chain, store_id, kronor, is_estimated from public.purchases',
  $$values ('potatis', '2026-12-28'::date, 'ica', '42', 24.5, true)$$, 'BR-20-A en avbockad vara sparas med dag, butik, pris och om priset var uppskattat');

insert into public.checked_items (week, item, quantity, purchase) values ('2026-W53', 'potatis', '1 kg', pg_temp.bought('potatis', 20))
  on conflict (household_id, week, item) do update set quantity = excluded.quantity, purchase = excluded.purchase;
select results_eq('select item, kronor from public.purchases', $$values ('potatis', 20::numeric)$$, 'BR-20-A samma vara som bockas av två gånger räknas en gång, som den senaste');

update public.checked_items set at_home = true;
select is_empty('select * from public.purchases', 'BR-20-A en vara som i stället finns hemma är inte köpt, även när appen är gammal och inte säger något om köpet');
update public.checked_items set at_home = false, purchase = pg_temp.bought('potatis', 20);
update public.checked_items set is_removed = true, purchase = null;
select is_empty('select * from public.purchases', 'BR-20-A en vara som tas bort från listan är inte köpt');
update public.checked_items set is_removed = false, purchase = pg_temp.bought('potatis', 20);
delete from public.checked_items;
select is_empty('select * from public.purchases', 'BR-20-A tas avbockningen bort försvinner köpet');

insert into public.checked_items (week, item, quantity) values ('2026-W53', 'salt', '');
select is_empty('select * from public.purchases', 'BR-20-A en gammal app kan fortfarande bocka av');
insert into public.checked_items (week, item, quantity, purchase) values
  ('2026-W53', 'ris', '1 kg', row('ris', current_date, null, null, null, false)), ('2027-W01', 'ris', '1 kg', pg_temp.bought('ris', 30));
select results_eq('select kronor from public.purchases order by 1', 'values (30::numeric), (null)', 'BR-20-A samma vara i två veckor är två köp, och butik och pris kan saknas');
select throws_ok($$insert into public.checked_items (week, item, quantity, purchase) values ('2026-W53', 'pasta', '', pg_temp.bought('pasta', -1))$$, '23514', null, 'BR-20-A ett pris är aldrig negativt');
delete from public.checked_items;

-- What the household has written.
insert into public.lists (id, name) values ('11111111-0000-0000-0000-000000000000', 'Apoteket');
insert into public.own_items (id, list_id, text) values
  ('22222222-0000-0000-0000-000000000000', null, '2 kaffe'), ('33333333-0000-0000-0000-000000000000', '11111111-0000-0000-0000-000000000000', 'plåster');
select is_empty('select * from public.purchases', 'BR-20-A det som är kvar att köpa är inte köpt');
update public.own_items set place = 'basket', marked_on = current_date, purchase = pg_temp.bought(text, 50);
select results_eq('select item from public.purchases order by 1', $$values ('2 kaffe'), ('plåster')$$, 'BR-20-A egna varor sparas också');
insert into public.own_items (id, text) values ('22222222-0000-0000-0000-000000000000', '2 kaffe') on conflict do nothing;
select results_eq('select count(*) from public.purchases', 'values (2::bigint)', 'BR-20-A en ny vara som skickas en gång till tar inte bort köpet');
update public.own_items set place = 'home', purchase = null where list_id is null;
select results_eq('select item from public.purchases', $$values ('plåster')$$, 'BR-20-A en egen vara som finns hemma är inte köpt');
delete from public.lists;
select results_eq('select item from public.purchases', $$values ('plåster')$$, 'BR-20-A köpet finns kvar när hela listan tas bort');
update public.own_items set place = 'basket', purchase = pg_temp.bought('kaffe', 50);
delete from public.own_items;
select results_eq('select item from public.purchases', $$values ('plåster')$$, 'BR-20-A en egen vara som tas bort från listan är inte köpt');

-- Only the database writes the history.
select throws_ok($$insert into public.purchases (source, item, bought_on, is_estimated) values ('x', 'x', current_date, false)$$, '42501', null, 'BR-20-A ingen skriver köp själv');
select throws_ok($$update public.purchases set kronor = 1$$, '42501', null, 'BR-20-A ingen ändrar köp själv');
select throws_ok('delete from public.purchases', '42501', null, 'BR-20-A ingen tar bort köp själv');

-- Ali lives with Anna, Bo does not.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select item from public.purchases', $$values ('plåster')$$, 'BR-20-A den andra i hushållet ser köpet');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty('select * from public.purchases', 'BR-8-C ett annat hushåll får noll rader');
insert into public.checked_items (week, item, quantity, purchase) values ('2026-W53', 'potatis', '1 kg', pg_temp.bought('potatis', 20));
select results_eq('select item from public.purchases', $$values ('potatis')$$, 'BR-8-C ett hushåll ser bara sina egna köp');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.purchases', 'BR-8-C ett konto utan hushåll ser inga köp');
select set_config('role', 'anon', true);
select throws_ok('select * from public.purchases', '42501', null, 'BR-8-C en utloggad kan inte läsa köp');

-- The nightly jobs have no account.
reset role;
select set_config('request.jwt.claims', '', true);
delete from public.purchases;
insert into public.own_items (household_id, id, text, place, marked_on, purchase) values
  ('aaaaaaaa-0000-0000-0000-000000000000', gen_random_uuid(), 'kaffe', 'basket', current_date - 8, pg_temp.bought('kaffe', 50, current_date - 8));
do $$ begin execute (select command from cron.job where active and jobname = 'radera-avbockade-egna-varor'); end $$;
select is_empty($$select * from public.own_items where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, 'BR-16-B den egna varan raderas efter en vecka');
select results_eq('select item from public.purchases', $$values ('kaffe')$$, 'BR-20-A köpet finns kvar när den egna varan raderas');

insert into public.checked_items (household_id, week, item, quantity, purchase) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '2025-W01', 'gammal', '', pg_temp.bought('gammal', 1, (current_date - interval '12 months 1 day')::date)),
  ('aaaaaaaa-0000-0000-0000-000000000000', '2025-W02', 'nästan gammal', '', pg_temp.bought('nästan gammal', 1, (current_date - interval '12 months')::date));
insert into public.own_items (household_id, id, text, place, marked_on, purchase) values
  ('aaaaaaaa-0000-0000-0000-000000000000', gen_random_uuid(), 'uråldrig', 'basket', '2020-12-28', pg_temp.bought('uråldrig', 1, '2020-12-28'));
do $$ begin execute (select command from cron.job where active and jobname = 'radera-gammal-historik'); end $$;
select results_eq('select item from public.purchases order by 1', $$values ('kaffe'), ('nästan gammal')$$, 'BR-20-A köp raderas efter 12 månader');
select is_empty($$select * from public.checked_items where item = 'gammal' and (purchase).item is not null$$, 'BR-20-A inte heller avbockningen minns köpet efter 12 månader');

delete from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000000';
select is_empty($$select * from public.purchases where household_id = 'aaaaaaaa-0000-0000-0000-000000000000'$$, 'BR-19-C köpen försvinner med hushållet');

select * from finish();
rollback;
