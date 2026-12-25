-- SYN-3-A: what the household leaves out. BR-8-C: it stays in the household. Everything here is rolled back.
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
select lives_ok($$insert into public.exclusions (kind, name) values ('allergy', 'sesam')$$, 'SYN-3-A en allergi sparas');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is_empty('select * from public.exclusions', 'BR-8-C en medlem ser inte vad det andra hushållet utesluter');
select lives_ok($$insert into public.exclusions (kind, name) values ('allergy', 'jordnötter'), ('dislike', 'jordnötter'), ('dislike', 'koriander')$$,
  'SYN-3-A allergi och ogillat sparas var för sig');
select throws_ok(format('insert into public.exclusions (kind, name) values (%L, %L)', kind, name), '23514', null, format('SYN-3-A går inte att spara: %s "%s"', kind, name))
  from (values ('allergy', 'koriander'), ('allergy', 'Jordnötter'), ('dislike', ''), ('dislike', ' oliver'), ('dislike', 'Oliver'), ('dislike', '123'), ('dislike', repeat('a', 61))) as wrong (kind, name);
select throws_ok($$insert into public.exclusions (household_id, kind, name) values ('bbbbbbbb-0000-0000-0000-000000000000', 'dislike', 'lök')$$,
  '42501', null, 'BR-8-C det går inte att utesluta något åt det andra hushållet');
select throws_ok($$update public.exclusions set household_id = 'bbbbbbbb-0000-0000-0000-000000000000'$$, '42501', null, 'BR-8-C en uteslutning går inte att ge till det andra hushållet');

-- Ali lives with Anna.
select pg_temp.sign_in('00000000-0000-0000-0000-0000000000a2');
select results_eq('select kind::text, name from public.exclusions order by 1, 2', $$values ('allergy', 'jordnötter'), ('dislike', 'jordnötter'), ('dislike', 'koriander')$$,
  'SYN-3-A den andra i hushållet ser samma uteslutningar');
select isnt_empty($$delete from public.exclusions where kind = 'dislike' and name = 'koriander' returning 1$$, 'SYN-3-A den andra i hushållet tar bort en uteslutning');
-- Without "where" only the rule itself applies. The last test shows that household b was left alone.
select lives_ok('delete from public.exclusions', 'BR-8-C ta bort utan villkor är tillåtet');

-- An account without a household.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is_empty('select * from public.exclusions', 'BR-8-C ett konto utan hushåll ser inga uteslutningar');
select throws_ok($$insert into public.exclusions (kind, name) values ('dislike', 'lök')$$, '42501', null, 'BR-8-C ett konto utan hushåll kan inte utesluta något');

-- Signed out.
select set_config('role', 'anon', true);
select throws_ok('select * from public.exclusions', '42501', null, 'BR-8-C en utloggad kan inte läsa uteslutningar');
select throws_ok($$insert into public.exclusions (kind, name) values ('dislike', 'lök')$$, '42501', null, 'BR-8-C en utloggad kan inte utesluta något');

-- Seen without row rules.
reset role;
select results_eq($$select name from public.exclusions where household_id in ('aaaaaaaa-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000000')$$, $$values ('sesam')$$,
  'BR-8-C det andra hushållets uteslutningar är orörda');

select * from finish();
rollback;
