-- BR-23: a new household starts with the guide, and only its members know how far it has come.
-- Everything here is rolled back.
begin;
select no_plan();

create function pg_temp.sign_in(id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;

-- Anna and Adam share a household. Bo has one of his own. Cleo has none.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'anna@example.test'),
  ('00000000-0000-0000-0000-0000000000aa', 'adam@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'bo@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.test');
insert into private.app_runners (user_id) values ('00000000-0000-0000-0000-00000000000b');
insert into public.households (id, guide) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'household'),
  ('bbbbbbbb-0000-0000-0000-000000000000', null);
insert into public.members (household_id, user_id, age_group, portion_factor, is_owner) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000a', 'adult', 1, true),
  ('aaaaaaaa-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000000aa', 'adult', 1, false),
  ('bbbbbbbb-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000000b', 'adult', 1, true);

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select results_eq('select guide::text, no_allergies from public.households', $$values ('household', false)$$, 'BR-23-B att inte ha svarat är inte samma sak som inga allergier');
select results_eq($$update public.households set guide = 'exclusions' returning guide::text$$, $$values ('exclusions')$$, 'BR-23-E steget sparas, och bara i det egna hushållet');
select throws_ok($$update public.households set guide = 'finished'$$, '22P02', null, 'BR-23-E bara steg som finns');

select pg_temp.sign_in('00000000-0000-0000-0000-0000000000aa');
select results_eq('update public.households set no_allergies = true returning guide::text', $$values ('exclusions')$$, 'BR-23-F en annan medlem svarar om allergier');

insert into public.exclusions (kind, name) values ('dislike', 'koriander');
select results_eq('select no_allergies from public.households', $$values (true)$$, 'BR-23-B något ni inte gillar ändrar inte svaret om allergier');
insert into public.exclusions (kind, name) values ('allergy', 'mjölk');
delete from public.exclusions where name = 'mjölk';
select results_eq('select no_allergies from public.households', $$values (false)$$, 'BR-23-B ett gammalt svar om inga allergier kommer inte tillbaka när en allergi tas bort');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty($$select id from public.households where guide is not null or no_allergies$$, 'BR-23-E ett annat hushåll ser inget av det');
select is_empty($$update public.households set guide = 'closed', no_allergies = false where id = 'aaaaaaaa-0000-0000-0000-000000000000' returning id$$, 'BR-23-E ett annat hushåll ändrar inget av det');

create temp table codes as select public.create_household_invite() as invite;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty($$update public.households set guide = 'closed' returning id$$, 'BR-8-C ett konto utan hushåll ändrar inget');
reset role;
grant select on codes to authenticated;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is(public.create_household(invite ->> 'code', 'Familjen Al'), 'created', 'BR-21-A hushållet startas') from codes;
select results_eq('select guide::text, no_allergies from public.households', $$values ('household', false)$$, 'BR-23-A ett nytt hushåll börjar med det första steget');

select set_config('request.jwt.claims', '{"role": "anon"}', true), set_config('role', 'anon', true);
select throws_ok($$update public.households set guide = 'closed'$$, '42501', null, 'BR-23-E en utloggad ändrar inget');

select * from finish();
rollback;
