-- BR-18-B, BR-18-E: what somebody has been told belongs to the person, not to the phone. A phone can get a new address at any time, and then everything on offer was told once more.
alter table private.told_offers add column member_id uuid references public.members on delete cascade;
update private.told_offers as told set member_id = phone.member_id from public.phones as phone where phone.endpoint = told.endpoint;
-- Somebody with two phones has the same campaign twice. The latest stays.
delete from private.told_offers as old using private.told_offers as other
  where (old.member_id, old.chain, old.store_id, old.product_id) = (other.member_id, other.chain, other.store_id, other.product_id) and old.ends_on is not distinct from other.ends_on
    and (old.told_at, old.endpoint) < (other.told_at, other.endpoint);
-- Takes the old unique constraint with it.
alter table private.told_offers drop column endpoint, alter column member_id set not null,
  add constraint told_offers_member_id_chain_store_id_product_id_ends_on_key unique nulls not distinct (member_id, chain, store_id, product_id, ends_on);

-- The three below are the same as before, but ask for the person. Their rights stay as they are.
create or replace function public.save_my_phone(endpoint text, p256dh text, auth text) returns boolean
language sql security definer set search_path = '' as $$
  delete from public.phones as old using public.members as me
    where me.user_id = auth.uid() and old.endpoint = save_my_phone.endpoint and old.member_id <> me.id;
  -- After more than a week without notices, a campaign that is back is new. See save_told.
  delete from private.told_offers as told using public.members as me
    where me.user_id = auth.uid() and told.member_id = me.id and told.told_at < now() - interval '8 days';
  insert into public.phones (endpoint, member_id, p256dh, auth)
    select save_my_phone.endpoint, me.id, save_my_phone.p256dh, save_my_phone.auth from public.members as me where me.user_id = auth.uid()
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth
    returning true
$$;

create or replace function public.phones_to_tell() returns table (endpoint text, p256dh text, auth text, stores jsonb)
language sql stable security definer set search_path = '' as $$
  select phone.endpoint, phone.p256dh, phone.auth, coalesce((
      select jsonb_agg(jsonb_build_object('chain', store.chain, 'name', store.name, 'hasCard', store."hasCard", 'offers', array(
          select offer || jsonb_build_object('isTold', exists (
              select from private.told_offers as told
              where told.member_id = member.id and told.chain = store.chain and told.store_id = store."storeId" and told.product_id = offer ->> 'id' and (told.ends_on = (offer ->> 'endsOn')::date) is not false
            ))
            from jsonb_array_elements(store.offers) with ordinality as each (offer, place) order by place
        )) order by store.name, store.chain, store."storeId")
        from private.offers_watched_by(member.household_id) as store
    ), '[]')
    from public.phones as phone
    join public.members as member on member.id = phone.member_id
    where member.wants_offers
$$;

-- The person knows about everything that is on offer now, on all the phones.
create or replace function public.save_told(endpoint text) returns void
language sql security definer set search_path = '' as $$
  insert into private.told_offers (member_id, chain, store_id, product_id, ends_on)
    select distinct member.id, store.chain, store."storeId", offer ->> 'id', (offer ->> 'endsOn')::date
      from public.phones as phone
      join public.members as member on member.id = phone.member_id
      cross join lateral private.offers_watched_by(member.household_id) as store
      cross join lateral jsonb_array_elements(store.offers) as offer
      where phone.endpoint = save_told.endpoint
    on conflict on constraint told_offers_member_id_chain_store_id_product_id_ends_on_key do update set told_at = now();
  -- Longer than a week, so that a store that could not be fetched once does not make its campaigns new.
  delete from private.told_offers as old using public.phones as phone where phone.endpoint = save_told.endpoint and old.member_id = phone.member_id and old.told_at < now() - interval '8 days';
$$;
