-- The way out of a household. The owner can take others out, and hands over before leaving.

-- Security definer in all of these, because members have no right to remove an account from the household or to choose the owner.
-- Each one locks the household first, so that two of them, or one of them and accept_invite, cannot both count on the other person staying.

-- null when the caller has none. Asked again after the wait, since the caller can have been taken out meanwhile.
create function private.lock_my_household() returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  perform from public.households where id = private.my_household_id() for update;
  return private.my_household_id();
end
$$;

-- The caller's household if the caller owns it, or else null.
create function private.lock_owned_household() returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_my_household();
  return (select household_id from public.members where user_id = auth.uid() and is_owner);
end
$$;

-- The person may have made or seen a code, and must not come back with it.
create function private.revoke_invites(household uuid) returns void
language sql security definer set search_path = ''
as $$ update public.invites set revoked_at = now() where household_id = household and used_at is null and revoked_at is null $$;

-- true when it is done. false when the caller may not, or the person is not there.
create function public.make_owner(member uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  household uuid := private.lock_owned_household();
begin
  if not exists (select from public.members where id = member and household_id = household and user_id is not null) then return false; end if;
  -- One at a time, because there can never be two.
  update public.members set is_owner = false where household_id = household and is_owner;
  update public.members set is_owner = true where id = member;
  return true;
end
$$;

-- Answers as make_owner.
create function public.remove_member(member uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  household uuid := private.lock_owned_household();
begin
  delete from public.members where id = member and household_id = household and not is_owner;
  if not found then return false; end if;
  perform private.revoke_invites(household);
  return true;
end
$$;

-- 'left', also when the caller already had. 'owner': someone else must be the owner first.
-- 'last': nobody else has an account there, so the household goes too, and the caller has not said yes to that.
create function public.leave_household(and_delete_it boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me public.members;
begin
  perform private.lock_my_household();
  select * into me from public.members where user_id = auth.uid();
  if me.id is null then return 'left'; end if;
  if not exists (select from public.members where household_id = me.household_id and user_id <> me.user_id) then
    if and_delete_it is not true then return 'last'; end if;
    delete from public.households where id = me.household_id;
    return 'left';
  end if;
  if me.is_owner then return 'owner'; end if;
  delete from public.members where id = me.id;
  perform private.revoke_invites(me.household_id);
  return 'left';
end
$$;

-- As before, but with the lock. Otherwise someone who is being taken out could get a code that nobody revokes.
create or replace function public.create_invite() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  household uuid := private.lock_my_household();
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

-- Tells the phones of the person who is no longer in the household, so that they forget it. See private.tell_household.
create function private.tell_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}', tg_table_name, old.user_id::text, true);
  return null;
end
$$;
create trigger tell_removed after delete on public.members
  for each row when (old.user_id is not null) execute function private.tell_removed();

revoke execute on function private.lock_my_household, private.lock_owned_household, private.revoke_invites, private.tell_removed from public;
revoke execute on function public.make_owner, public.remove_member, public.leave_household from public, anon, service_role;
grant execute on function public.make_owner, public.remove_member, public.leave_household to authenticated;
