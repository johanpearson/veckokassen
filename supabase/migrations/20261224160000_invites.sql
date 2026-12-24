-- One person joins the household with the code. Used and stopped invites stay, so that the app can say why a code does not work.
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  -- Enough without a salt, since the code is random and not chosen by a person.
  code_hash bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  revoked_at timestamptz
);
create index on public.invites (household_id);

alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated, service_role;
-- Everything but the hash.
grant select (id, household_id, created_at, expires_at, used_at, revoked_at), update (revoked_at) on public.invites to authenticated;

create policy "Members see their household's invites" on public.invites
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members revoke their household's invites" on public.invites
  for update to authenticated using (household_id = (select private.my_household_id()) and used_at is null)
  with check (household_id = (select private.my_household_id()) and revoked_at is not null);

-- The members have no names, so the app numbers them in the order they came.
alter table public.members add column joined_at timestamptz not null default now();

-- Only for accept_invite. Nobody has any right to it.
create table private.invite_tries (
  user_id uuid primary key references auth.users on delete cascade,
  tries integer not null,
  since timestamptz not null
);
alter table private.invite_tries enable row level security;
revoke all on private.invite_tries from public, anon, authenticated, service_role;

-- The alphabet of the code has no I, L or O, so they can only be a misread 1 or 0.
create function private.invite_hash(code text) returns bytea
language sql immutable set search_path = ''
as $$ select sha256(convert_to(translate(regexp_replace(upper(code), '[^0-9A-Z]', '', 'g'), 'ILO', '110'), 'UTF8')) $$;
revoke execute on function private.invite_hash from public;

-- The code is only ever seen in this answer. Security definer, because members have no right to choose a code themselves.
create function public.create_invite() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  household uuid := private.my_household_id();
  -- Bytes 6 to 9 are not used, since parts of them say which kind of uuid it is.
  random bytea := uuid_send(gen_random_uuid());
  code text;
  created public.invites;
begin
  if household is null then
    raise insufficient_privilege using message = 'Only members can invite';
  end if;
  -- 10 characters with 32 possible values each, so 50 random bits.
  select string_agg(substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ', get_byte(random, byte) % 32 + 1, 1), '' order by byte)
    into code from unnest(array[0, 1, 2, 3, 4, 5, 10, 11, 12, 13]) as byte;
  insert into public.invites (household_id, code_hash) values (household, private.invite_hash(code)) returning * into created;
  return jsonb_build_object('id', created.id, 'expiresAt', created.expires_at, 'code', left(code, 5) || '-' || right(code, 5));
end
$$;

-- Security definer, because the account has no household yet. Knowing the code is all that counts, never the e-mail address.
-- The answer says why it did not work. An error would undo the counting of the tries.
create function public.accept_invite(code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  try integer;
  my_household uuid;
  invite public.invites;
begin
  -- Also locks the row, so that tries at the same time are counted one by one.
  insert into private.invite_tries as mine (user_id, tries, since) values (me, 1, now())
    on conflict (user_id) do update set
      tries = case when mine.since <= now() - interval '1 hour' then 1 else mine.tries + 1 end,
      since = case when mine.since <= now() - interval '1 hour' then now() else mine.since end
    returning tries into try;
  my_household := private.my_household_id();
  if my_household is not null then
    -- The answer to an earlier try can have been lost, so a used code to the own household gets the same answer again.
    return case when exists (
      select from public.invites as mine
      where mine.code_hash = private.invite_hash(accept_invite.code) and mine.household_id = my_household and mine.used_at is not null
    ) then 'joined' else 'has_household' end;
  end if;
  if try > 10 then return 'too_many_tries'; end if;

  select * into invite from public.invites where code_hash = private.invite_hash(accept_invite.code) for update;
  if invite.id is null then return 'unknown'; end if;
  if invite.used_at is not null then return 'used'; end if;
  if invite.revoked_at is not null then return 'revoked'; end if;
  if invite.expires_at <= now() then return 'expired'; end if;

  insert into public.members (household_id, user_id, age_group, portion_factor) values (invite.household_id, me, 'adult', 1);
  update public.invites set used_at = now() where id = invite.id;
  return 'joined';
end
$$;
revoke execute on function public.create_invite, public.accept_invite from public, anon, service_role;
grant execute on function public.create_invite, public.accept_invite to authenticated;
