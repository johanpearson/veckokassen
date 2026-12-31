-- BR-18-E: what a person wants notices about belongs to the person, not to the phone. A phone can lose its address at any time, and the app then turns the notices on again.
-- The household can read these, like the rest of the member. Members can change each other's age and portions, so only the function below changes them, and only the own row.
alter table public.members
  add column wants_offers boolean not null default false,
  add column wants_list boolean not null default false;

update public.members as member set wants_offers = phone.offers, wants_list = phone.list
  from (select member_id, bool_or(wants_offers) as offers, bool_or(wants_list) as list from public.phones group by member_id) as phone
  where phone.member_id = member.id;

-- A choice that is left out stays as it is, since it can have been changed on another phone. null when the account has no household.
create function public.save_my_notice_choices(wants_offers boolean default null, wants_list boolean default null) returns boolean
language sql security definer set search_path = '' as $$
  update public.members as member
    set wants_offers = coalesce(save_my_notice_choices.wants_offers, member.wants_offers), wants_list = coalesce(save_my_notice_choices.wants_list, member.wants_list)
    where member.user_id = auth.uid() returning true
$$;

-- The same as before, without the choices.
drop function public.save_my_phone(text, text, text, boolean, boolean);
create function public.save_my_phone(endpoint text, p256dh text, auth text) returns boolean
language sql security definer set search_path = '' as $$
  delete from public.phones as old using public.members as me
    where me.user_id = auth.uid() and old.endpoint = save_my_phone.endpoint and old.member_id <> me.id;
  insert into public.phones (endpoint, member_id, p256dh, auth)
    select save_my_phone.endpoint, me.id, save_my_phone.p256dh, save_my_phone.auth from public.members as me where me.user_id = auth.uid()
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth
    returning true
$$;

-- The three below are the same as before, but ask the member.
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
    where member.wants_offers
$$;

create or replace function public.phones_for_list_notice(notice uuid) returns table (endpoint text, p256dh text, auth text, member_id uuid)
language sql stable security definer set search_path = '' as $$
  select phone.endpoint, phone.p256dh, phone.auth, member.id
    from private.list_notices as approved
    join public.members as member on member.household_id = approved.household_id and member.id <> approved.sender_id and (approved.member_id is null or member.id = approved.member_id) and member.wants_list
    join public.phones as phone on phone.member_id = member.id
    where approved.id = phones_for_list_notice.notice
$$;

create or replace function public.who_hears_of_list() returns table (member_id uuid, hears boolean)
language sql stable security definer set search_path = '' as $$
  select other.id, other.wants_list and exists (select from public.phones as phone where phone.member_id = other.id)
    from public.members as me
    join public.members as other on other.household_id = me.household_id and other.id <> me.id and other.user_id is not null
    where me.user_id = auth.uid()
$$;

alter table public.phones drop column wants_offers, drop column wants_list;

revoke execute on function public.save_my_phone, public.save_my_notice_choices from public, anon, authenticated, service_role;
grant execute on function public.save_my_phone, public.save_my_notice_choices to authenticated;
