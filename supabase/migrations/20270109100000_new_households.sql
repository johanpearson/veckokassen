-- "Hushåll i appen" in Min profil. Whoever runs the app invites others, who get a household of their own.

-- Only the default for the households that are there already, and for the one from supabase/scripts/create-household.sql. An invited person chooses a name.
alter table public.households
  add column name text not null default 'Vårt hushåll' check (name = btrim(name) and char_length(name) between 1 and 40);

-- Set by supabase/scripts/set-app-runner.sql. Nobody has any right to it.
create table private.app_runners (user_id uuid primary key references auth.users on delete cascade);
alter table private.app_runners enable row level security;
revoke all on private.app_runners from public, anon, authenticated, service_role;

-- Whether the caller runs the app. Never without a household, as for everything else. Security definer in all of these, because nobody has a right to the table, to other households or to choose a code.
create function public.runs_app() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select from private.app_runners where user_id = auth.uid()) and private.my_household_id() is not null $$;

-- Apart from the invites to a household, so that neither can be used as the other.
create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  code_hash bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  revoked_at timestamptz,
  -- The one that was made with it. null also when that is deleted.
  household_id uuid references public.households on delete set null
);
create index on public.household_invites (household_id);

alter table public.household_invites enable row level security;
revoke all on public.household_invites from anon, authenticated, service_role;
-- Everything but the hash and whose it became.
grant select (id, created_at, expires_at, used_at, revoked_at), update (revoked_at) on public.household_invites to authenticated;

create policy "Whoever runs the app sees the invites" on public.household_invites
  for select to authenticated using ((select public.runs_app()));
create policy "Whoever runs the app revokes the invites" on public.household_invites
  for update to authenticated using ((select public.runs_app()) and used_at is null)
  with check ((select public.runs_app()) and revoked_at is not null);

create function public.households_in_app() returns table (id uuid, name text, people integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.runs_app() then
    raise insufficient_privilege using message = 'Only whoever runs the app sees the households';
  end if;
  return query select household.id, household.name, (select count(*)::integer from public.members where household_id = household.id)
    from public.households as household order by household.name, household.id;
end
$$;

-- true when it is done. false when the caller does not own a household.
create function public.rename_household(name text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  household uuid := private.lock_owned_household();
begin
  update public.households as mine set name = btrim(rename_household.name) where mine.id = household;
  return found;
end
$$;

-- As it was in create_invite: 10 characters with 32 possible values each, so 50 random bits.
create function private.new_code() returns text
language sql volatile set search_path = '' as $$
  -- Bytes 6 to 9 are not used, since parts of them say which kind of uuid it is.
  with random as materialized (select uuid_send(gen_random_uuid()) as bytes)
  select string_agg(substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ', get_byte(bytes, byte) % 32 + 1, 1) || case when byte = 4 then '-' else '' end, '' order by byte)
    from random, unnest(array[0, 1, 2, 3, 4, 5, 10, 11, 12, 13]) as byte
$$;

create or replace function public.create_invite() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  household uuid := private.lock_my_household();
  code text := private.new_code();
  created public.invites;
begin
  if household is null then
    raise insufficient_privilege using message = 'Only members can invite';
  end if;
  insert into public.invites (household_id, code_hash) values (household, private.invite_hash(code)) returning * into created;
  return jsonb_build_object('id', created.id, 'expiresAt', created.expires_at, 'code', code);
end
$$;

create function public.create_household_invite() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  code text := private.new_code();
  created public.household_invites;
begin
  if not public.runs_app() then
    raise insufficient_privilege using message = 'Only whoever runs the app can invite households';
  end if;
  insert into public.household_invites (code_hash) values (private.invite_hash(code)) returning * into created;
  return jsonb_build_object('id', created.id, 'expiresAt', created.expires_at, 'code', code);
end
$$;

-- How many times the caller has tried a code within an hour, of either kind and with this one.
-- Also locks the row, so that tries at the same time are counted one by one.
create function private.count_try() returns integer
language sql security definer set search_path = '' as $$
  insert into private.invite_tries as mine (user_id, tries, since) values (auth.uid(), 1, now())
    on conflict (user_id) do update set
      tries = case when mine.since <= now() - interval '1 hour' then 1 else mine.tries + 1 end,
      since = case when mine.since <= now() - interval '1 hour' then now() else mine.since end
    returning tries
$$;

-- Why an invite of either kind does not work. null when it does.
create function private.invite_refusal(used_at timestamptz, revoked_at timestamptz, expires_at timestamptz) returns text
language sql stable set search_path = '' as $$
  select case when used_at is not null then 'used' when revoked_at is not null then 'revoked' when expires_at <= now() then 'expired' end
$$;

-- As before, and 'new_household' when the code is for create_household instead. It is not used up here.
create or replace function public.accept_invite(code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  try integer := private.count_try();
  my_household uuid := private.my_household_id();
  hash bytea := private.invite_hash(accept_invite.code);
  invite public.invites;
  to_new public.household_invites;
  refusal text;
begin
  if my_household is not null then
    -- The answer to an earlier try can have been lost, so a used code to the own household gets the same answer again.
    return case when exists (
      select from public.invites as mine where mine.code_hash = hash and mine.household_id = my_household and mine.used_at is not null
    ) then 'joined' else 'has_household' end;
  end if;
  if try > 10 then return 'too_many_tries'; end if;

  select * into invite from public.invites where code_hash = hash for update;
  if invite.id is null then
    select * into to_new from public.household_invites where code_hash = hash;
    if to_new.id is null then return 'unknown'; end if;
    return coalesce(private.invite_refusal(to_new.used_at, to_new.revoked_at, to_new.expires_at), 'new_household');
  end if;
  refusal := private.invite_refusal(invite.used_at, invite.revoked_at, invite.expires_at);
  if refusal is not null then return refusal; end if;

  insert into public.members (household_id, user_id, age_group, portion_factor) values (invite.household_id, auth.uid(), 'adult', 1);
  update public.invites set used_at = now() where id = invite.id;
  return 'joined';
end
$$;

-- 'created', or why not, as in accept_invite. The caller owns the new household, and the app asks where it should open.
create function public.create_household(code text, name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  try integer := private.count_try();
  my_household uuid := private.my_household_id();
  invite public.household_invites;
  refusal text;
begin
  select * into invite from public.household_invites where code_hash = private.invite_hash(create_household.code) for update;
  if my_household is not null then
    -- The answer to an earlier try can have been lost.
    return case when invite.household_id = my_household then 'created' else 'has_household' end;
  end if;
  if try > 10 then return 'too_many_tries'; end if;
  if invite.id is null then return 'unknown'; end if;
  refusal := private.invite_refusal(invite.used_at, invite.revoked_at, invite.expires_at);
  if refusal is not null then return refusal; end if;

  insert into public.households (name) values (nullif(btrim(create_household.name), '')) returning id into my_household;
  insert into public.members (household_id, user_id, age_group, portion_factor, is_owner) values (my_household, auth.uid(), 'adult', 1, true);
  update public.household_invites set used_at = now(), household_id = my_household where id = invite.id;
  return 'created';
end
$$;

revoke execute on function private.new_code, private.count_try, private.invite_refusal from public;
revoke execute on function public.runs_app, public.households_in_app, public.rename_household, public.create_household_invite, public.create_household from public, anon, service_role;
grant execute on function public.runs_app, public.households_in_app, public.rename_household, public.create_household_invite, public.create_household to authenticated;
