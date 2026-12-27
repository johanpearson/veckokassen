-- Notices about what is on offer, "Notiser om nedsatta varor" in Min profil. The job in supabase/functions/skicka-notiser sends them after the prices are fetched.
-- A row for each phone where somebody has turned them on. It goes with the member, so whoever leaves the household or deletes the account gets no more.
create table public.phones (
  -- The address that the browser's own service gave the phone. Whoever knows it can try to send there, so only the person sees it.
  -- Only the services of the browsers, since the job calls whatever is here.
  endpoint text primary key check (char_length(endpoint) <= 2000
    and endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'),
  member_id uuid not null references public.members on delete cascade,
  -- What the text is encrypted with, so that the service cannot read it. See RFC 8291.
  p256dh text not null check (p256dh ~ '^[\w-]{87}$'),
  auth text not null check (auth ~ '^[\w-]{22}$')
);
create index on public.phones (member_id);

alter table public.phones enable row level security;
revoke all on public.phones from anon, authenticated, service_role;
grant select, delete on public.phones to authenticated;

create policy "People see their own phones" on public.phones
  for select to authenticated using (member_id = (select id from public.members where user_id = (select auth.uid())));
create policy "People turn off their own phones" on public.phones
  for delete to authenticated using (member_id = (select id from public.members where user_id = (select auth.uid())));

-- Security definer, because the phone can still belong to someone who used it before. null when the account has no household.
create function public.save_my_phone(endpoint text, p256dh text, auth text) returns boolean
language sql security definer set search_path = '' as $$
  delete from public.phones as old using public.members as me
    where me.user_id = auth.uid() and old.endpoint = save_my_phone.endpoint and old.member_id <> me.id;
  insert into public.phones (endpoint, member_id, p256dh, auth)
    select save_my_phone.endpoint, me.id, save_my_phone.p256dh, save_my_phone.auth from public.members as me where me.user_id = auth.uid()
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth
    returning true
$$;

-- The campaigns that a phone has been told about, or that were there when it was told about others. Nobody has any right to it.
create table private.told_offers (
  endpoint text not null references public.phones on delete cascade,
  chain text not null,
  store_id text not null,
  product_id text not null,
  -- A new end is a new campaign, but not one that was missing before.
  ends_on date,
  -- When it was last on offer.
  told_at timestamptz not null default now(),
  unique nulls not distinct (endpoint, chain, store_id, product_id, ends_on)
);
alter table private.told_offers enable row level security;
revoke all on private.told_offers from public, anon, authenticated, service_role;

-- The same as public.watched_offers was, but for any household, since the job has none. Each campaign has its id and endsOn too.
create function private.offers_watched_by(household uuid) returns table (chain text, "storeId" text, name text, "hasCard" boolean, offers jsonb)
language sql stable security definer set search_path = '' as $$
  select store.chain, store.store_id, store.name, store.has_card, coalesce((
      select jsonb_agg(jsonb_build_object('id', price.product_id, 'endsOn', price.offer_ends_on, 'ware', watched.ware, 'name', price.name, 'brand', price.brand, 'amount', price.amount, 'unit', price.unit, 'price', price.price, 'memberPrice', price.member_price, 'multiPrice', price.multi_price, 'multiCount', price.multi_count,
          'memberMultiPrice', price.member_multi_price, 'memberMultiCount', price.member_multi_count, 'offerPrice', price.offer_price, 'normalPrice', price.normal_price, 'offerLabel', price.offer_label) order by watched.ware, price.product_id)
        from public.watched_wares as watched
        left join public.store_wares as linked on linked.household_id = watched.household_id and linked.ware = watched.ware and linked.chain = store.chain and linked.store_id = store.store_id
        join public.store_prices as price on price.chain = store.chain and price.store_id = store.store_id and price.offer_price is not null
          -- As in the policy on store_prices, which does not apply here.
          and case when price.offer_ends_on is null then price.fetched_at > now() - interval '4 days' else price.offer_ends_on >= (now() at time zone 'Europe/Stockholm')::date end
          -- What is linked, by its barcode or else the chain's own number, and what is on the same shelf.
          and (watched.ware = any (price.shelf_wares || price.wares) or case when linked.product ->> 'gtin' is null then price.product_id = linked.product ->> 'id' else price.gtin = linked.product ->> 'gtin' end)
          and (watched.only_brand is null or lower(price.brand) = lower(watched.only_brand))
          -- As in prices_for_list.
          and (store.is_whole and linked.is_reviewed and linked.product is null) is not true
        where watched.household_id = household
    ), '[]')
    from public.stores as store
    where store.is_chosen and store.household_id = household
    order by store.name, store.chain, store.store_id
$$;

-- Security definer, because members have no right to ask for another household.
create or replace function public.watched_offers() returns table (chain text, "storeId" text, name text, "hasCard" boolean, offers jsonb)
language sql stable security definer set search_path = '' as $$ select * from private.offers_watched_by(private.my_household_id()) $$;

-- The three below are for the job only.
-- Each phone with the campaigns in its household's stores, as from watched_offers. isTold: the phone knows about it already.
create function public.phones_to_tell() returns table (endpoint text, p256dh text, auth text, stores jsonb)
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
$$;

-- The phone knows about everything that is on offer now.
create function public.save_told(endpoint text) returns void
language sql security definer set search_path = '' as $$
  insert into private.told_offers (endpoint, chain, store_id, product_id, ends_on)
    select distinct phone.endpoint, store.chain, store."storeId", offer ->> 'id', (offer ->> 'endsOn')::date
      from public.phones as phone
      join public.members as member on member.id = phone.member_id
      cross join lateral private.offers_watched_by(member.household_id) as store
      cross join lateral jsonb_array_elements(store.offers) as offer
      where phone.endpoint = save_told.endpoint
    on conflict on constraint told_offers_endpoint_chain_store_id_product_id_ends_on_key do update set told_at = now();
  -- Longer than a week, so that a store that could not be fetched once does not make its campaigns new.
  delete from private.told_offers as old where old.endpoint = save_told.endpoint and old.told_at < now() - interval '8 days';
$$;

create function public.remove_phone(endpoint text) returns void
language sql security definer set search_path = '' as $$ delete from public.phones as old where old.endpoint = remove_phone.endpoint $$;

revoke execute on function private.offers_watched_by from public;
revoke execute on function public.save_my_phone, public.phones_to_tell, public.save_told, public.remove_phone from public, anon, authenticated, service_role;
grant execute on function public.save_my_phone to authenticated;
grant execute on function public.phones_to_tell, public.save_told, public.remove_phone to service_role;
