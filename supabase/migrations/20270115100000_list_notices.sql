-- "Notiser om inköpslistan" in Min profil. Someone presses, and supabase/functions/meddela-listan sends a notice to the others in the household. See D-meddela in docs/plan/plan.json.

-- Those who have turned on notices already did it for the offers.
alter table public.phones add column wants_offers boolean not null default true;
alter table public.phones add column wants_list boolean not null default false;
alter table public.phones alter column wants_offers drop default, alter column wants_list drop default,
  add constraint wants_something check (wants_offers or wants_list);

-- The same as before, with the two choices. An app from before them only sends the first three.
drop function public.save_my_phone(text, text, text);
create function public.save_my_phone(endpoint text, p256dh text, auth text, wants_offers boolean default true, wants_list boolean default false) returns boolean
language sql security definer set search_path = '' as $$
  delete from public.phones as old using public.members as me
    where me.user_id = auth.uid() and old.endpoint = save_my_phone.endpoint and old.member_id <> me.id;
  insert into public.phones (endpoint, member_id, p256dh, auth, wants_offers, wants_list)
    select save_my_phone.endpoint, me.id, save_my_phone.p256dh, save_my_phone.auth, save_my_phone.wants_offers, save_my_phone.wants_list from public.members as me where me.user_id = auth.uid()
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, wants_offers = excluded.wants_offers, wants_list = excluded.wants_list
    returning true
$$;

-- The same as before, but only for the phones that want to know about offers.
create or replace function public.phones_to_tell() returns table (endpoint text, p256dh text, auth text, stores jsonb)
language sql stable security definer set search_path = '' as $$
  select phone.endpoint, phone.p256dh, phone.auth, coalesce((
      select jsonb_agg(jsonb_build_object('chain', store.chain, 'name', store.name, 'hasCard', store."hasCard", 'offers', array(
          select offer || jsonb_build_object('isTold', exists (
              select from private.told_offers as told
              where told.endpoint = phone.endpoint and told.chain = store.chain and told.store_id = store."storeId" and told.product_id = offer ->> 'id' and (told.ends_on = (offer ->> 'endsOn')::date) is not false
            ))
            from jsonb_array_elements(store.offers) with ordinality as each (offer, place) order by place
        )) order by store.name, store.chain, store."storeId")
        from private.offers_watched_by(member.household_id) as store
    ), '[]')
    from public.phones as phone
    join public.members as member on member.id = phone.member_id
    where phone.wants_offers
$$;

-- A notice about the list that somebody was allowed to send. Only for the last hour, which is what the limit counts. Nobody has any right to it.
create table private.list_notices (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households on delete cascade,
  sender_id uuid not null references public.members on delete cascade,
  -- null is everyone else.
  member_id uuid references public.members on delete cascade,
  approved_at timestamptz not null default now()
);
create index on private.list_notices (household_id);
alter table private.list_notices enable row level security;
revoke all on private.list_notices from public, anon, authenticated, service_role;

-- Asked as the person who sends. Gives the id that phones_for_list_notice wants and the names for the text, or a problem. A list_id of null is Mat, and a member_id of null is everyone else.
create function public.claim_list_notice(list_id uuid, member_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me public.members;
  list_name text;
  notice uuid;
begin
  select * into me from public.members where user_id = auth.uid();
  select name into list_name from public.lists where household_id = me.household_id and id = claim_list_notice.list_id;
  if me.id is null
    or (claim_list_notice.list_id is not null and list_name is null)
    or (claim_list_notice.member_id is not null and not exists (
      select from public.members as other where other.id = claim_list_notice.member_id and other.household_id = me.household_id and other.user_id is not null and other.id <> me.id
    )) then
    return '{"problem": "unknown"}';
  end if;
  -- Two at the same moment must not both be the tenth.
  perform from public.households where id = me.household_id for no key update;
  delete from private.list_notices where household_id = me.household_id and approved_at < now() - interval '1 hour';
  if (select count(*) from private.list_notices where household_id = me.household_id) >= 10 then
    return '{"problem": "tooMany"}';
  end if;
  insert into private.list_notices (household_id, sender_id, member_id) values (me.household_id, me.id, claim_list_notice.member_id) returning id into notice;
  return jsonb_build_object('id', notice, 'from', me.name, 'list', list_name);
end
$$;

-- For the edge function only, since nobody may see somebody else's phone.
create function public.phones_for_list_notice(notice uuid) returns table (endpoint text, p256dh text, auth text, member_id uuid)
language sql stable security definer set search_path = '' as $$
  select phone.endpoint, phone.p256dh, phone.auth, member.id
    from private.list_notices as approved
    join public.members as member on member.household_id = approved.household_id and member.id <> approved.sender_id and (approved.member_id is null or member.id = approved.member_id)
    join public.phones as phone on phone.member_id = member.id and phone.wants_list
    where approved.id = phones_for_list_notice.notice
$$;

revoke execute on function public.save_my_phone, public.claim_list_notice, public.phones_for_list_notice from public, anon, authenticated, service_role;
grant execute on function public.save_my_phone, public.claim_list_notice to authenticated;
grant execute on function public.phones_for_list_notice to service_role;
