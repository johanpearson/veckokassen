-- BR-6-A: the household's store for a week, and the prices that the list needs. BR-8-C: they stay in the household. Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.hit(id text, gtin text) returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'gtin', gtin, 'name', 'Smör', 'amount', 500, 'unit', 'g', 'isForSale', true);
$$;

-- Anna and Ali live in household a, Bo in household b, and Cleo has an account but no household.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'ali@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into public.households (id, has_store_prices) values
  ('aaaaaaaa-0000-0000-0000-000000000000', true),
  ('bbbbbbbb-0000-0000-0000-000000000000', true);
insert into public.members (household_id, user_id, age_group, portion_factor) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000a2', 'adult', 1),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.stores (chain, store_id, name, is_whole) values ('ica', 'test-1', 'ICA Exempel', true), ('coop', 'test-4', 'Coop Exempel', false);
insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product) values ('smör', 'ica', 'test-1', jsonb_build_array(pg_temp.hit('9', null)), true, pg_temp.hit('9', null));
insert into public.week_stores (week, chain, store_id) values ('2026-W53', 'coop', 'test-4');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.stores (chain, store_id, name, is_whole, has_card, is_chosen) values
  ('ica', 'test-1', 'ICA Exempel', true, true, true), ('lidl', 'test-3', 'Lidl Exempel', false, false, true), ('citygross', 'test-5', 'City Gross Exempel', true, false, false);
insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product) values
  ('smör', 'ica', 'test-1', jsonb_build_array(pg_temp.hit('7', '0123')), true, pg_temp.hit('7', '0123')),
  ('gul lök', 'ica', 'test-1', jsonb_build_array(pg_temp.hit('5', null)), true, pg_temp.hit('5', null)),
  ('mjölk', 'ica', 'test-1', '[]', true, null),
  ('ost', 'ica', 'test-1', jsonb_build_array(pg_temp.hit('6', null)), false, null);

reset role;
insert into public.store_prices (chain, store_id, product_id, gtin, name, amount, unit, wares, price, member_price, offer_price, offer_label, offer_ends_on, fetched_at) values
  -- Primat has another id for the same barcode.
  ('ica', 'test-1', '70', '0123', 'Smör', 500, 'g', '{}', 55, 45, null, null, null, now()),
  ('ica', 'test-1', '8', null, 'Smör Osaltat', 250, 'g', '{smör,osaltat smör}', 30, null, 20, '2 för 40', null, now()),
  ('ica', 'test-1', '5', null, 'Gul lök', 1, 'kg', '{gul lök}', 12.5, null, null, null, null, now()),
  ('ica', 'test-1', '6', null, 'Ost', 500, 'g', '{}', 50, null, null, null, null, now()),
  ('ica', 'test-1', '9', null, 'Annat smör', 500, 'g', '{}', 70, null, null, null, null, now()),
  ('lidl', 'test-3', '5', null, 'Smör', 500, 'g', '{smör}', 49, null, 40, null, (now() at time zone 'Europe/Stockholm')::date - 1, now()),
  ('coop', 'test-4', '1', null, 'Smör', 500, 'g', '{smör}', 1, null, 1, null, null, now());
update public.store_prices set brand = 'Exempelmejeriet' where chain = 'ica' and store_id = 'test-1' and product_id = '8';

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
create function pg_temp.told(week text, wares text[]) returns table (store text, has_card boolean, is_for_week boolean, prices text) language sql as $$
  select chain, "hasCard", "isForWeek", (select string_agg((each ->> 'ware') || ' ' || (each ->> 'price'), ', ' order by each ->> 'ware', each ->> 'price') from jsonb_array_elements(prices) as each)
    from public.prices_for_list(told.week, told.wares);
$$;
select results_eq($$select * from pg_temp.told('2026-W53', array['smör', 'gul lök', 'mjölk', 'ost'])$$,
  $$values ('ica', true, false, 'gul lök 12.5, smör 30, smör 55'), ('lidl', false, false, null)$$,
  'BR-6-A listan får priserna i varje vald butik: det hushållet har godkänt, på streckkod eller butikens nummer, och kampanjer på samma vara');
select results_eq($$select each from public.prices_for_list('2026-W53', array['smör']), jsonb_array_elements(prices) as each where each ->> 'price' = '30'$$,
  $$values ('{"ware": "smör", "name": "Smör Osaltat", "brand": "Exempelmejeriet", "amount": 250, "unit": "g", "price": 30, "memberPrice": null, "multiPrice": null, "multiCount": null, "memberMultiPrice": null, "memberMultiCount": null, "offerPrice": 20, "normalPrice": null, "offerLabel": "2 för 40"}'::jsonb)$$,
  'BR-6-B priset har samma namn som i packages/domain, och bara varan som frågan gäller');

select results_eq($$select each ->> 'name', each -> 'brand' from public.prices_for_list('2026-W53', array['gul lök']), jsonb_array_elements(prices) as each$$, $$values ('Gul lök', 'null'::jsonb)$$, 'BR-6-B en produkt utan märke har namnet ändå');

select results_eq($$select jsonb_path_query_array(prices, '$[*].name') from public.prices_for_list('2026-W53', array['smör']) where chain = 'ica'$$, array['["Smör", "Smör Osaltat"]'::jsonb], 'BR-6-B produkterna kommer alltid i samma ordning');

-- A campaign that ends on a Sunday. Far ahead, so that it holds today too.
reset role;
update public.store_prices set offer_ends_on = '2099-12-27' where product_id = '8';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq($$select prices from pg_temp.told('2099-W52', array['smör']) where store = 'ica'$$, array['smör 30, smör 55'], 'BR-6-B en kampanj gäller veckan då den slutar');
select results_eq($$select prices from pg_temp.told('2099-W53', array['smör']) where store = 'ica'$$, array['smör 55'], 'BR-6-B en kampanj som slutar före veckan räknas inte');

-- The choice for the week.
select lives_ok($$insert into public.week_stores (week, chain, store_id) values ('2026-W53', 'ica', 'test-1')$$, 'BR-6-A en butik väljs för veckan');
select throws_ok($$insert into public.week_stores (week, chain, store_id) values ('2026-W54', 'ica', 'test-1')$$, '23514', null, 'BR-6-A veckan 2026-W54 finns inte');
select throws_ok($$insert into public.week_stores (week, chain, store_id) values ('2027-W01', 'coop', 'test-4')$$, '23503', null, 'BR-8-C det går inte att välja en butik som bara det andra hushållet har');
select throws_ok($$insert into public.week_stores (household_id, week, chain, store_id) values ('bbbbbbbb-0000-0000-0000-000000000000', '2027-W01', 'ica', 'test-1')$$, '42501', null, 'BR-8-C det går inte att välja åt det andra hushållet');
select throws_ok($$update public.week_stores set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, '42501', null, 'BR-8-C valet går inte att ge till det andra hushållet');

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select week, chain from public.week_stores', $$values ('2026-W53', 'ica')$$, 'BR-6-A valet gäller hela hushållet, BR-8-C och det andra hushållets syns inte');
select results_eq($$select store, is_for_week from pg_temp.told('2026-W53', '{}')$$, $$values ('ica', true), ('lidl', false)$$, 'BR-6-A listan vet vilken butik som är vald');
select results_eq($$select store, is_for_week from pg_temp.told('2027-W01', '{}')$$, $$values ('ica', false), ('lidl', false)$$, 'BR-6-A valet gäller bara den veckan');
select lives_ok($$insert into public.week_stores (week, chain, store_id) values ('2026-W53', 'lidl', 'test-3') on conflict (household_id, week) do update set week = excluded.week, chain = excluded.chain, store_id = excluded.store_id$$, 'BR-6-A den andra i hushållet kan välja en annan');
select results_eq('select chain from public.week_stores', $$values ('lidl')$$, 'BR-6-A det finns ett val per vecka');
-- Without "where" only the rule itself applies. The last test shows that household b was left alone.
select lives_ok($$update public.week_stores set week = '2026-W53'$$, 'BR-8-C ändra utan villkor är tillåtet');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.week_stores', 'BR-8-C ett konto utan hushåll ser inga val');
select is_empty($$select * from public.prices_for_list('2026-W53', array['smör'])$$, 'BR-8-C ett konto utan hushåll får inga priser');
select throws_ok($$insert into public.week_stores (week, chain, store_id) values ('2026-W53', 'ica', 'test-1')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte välja');

-- Signed out.
select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok(query, '42501', null, 'BR-8-C en utloggad kan inte: ' || query) from unnest(array[
  'select * from public.week_stores', $$insert into public.week_stores (week, chain, store_id) values ('2026-W53', 'ica', 'test-1')$$, $$select * from public.prices_for_list('2026-W53', array['smör'])$$]) as query;

-- Seen without row rules.
reset role;
select results_eq($$select week, chain from public.week_stores where household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, $$values ('2026-W53', 'coop')$$, 'BR-8-C det andra hushållets val är orört');

select * from finish();
rollback;
