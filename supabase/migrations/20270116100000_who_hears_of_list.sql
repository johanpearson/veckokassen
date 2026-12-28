-- For the sheet Meddela, see D-meddela in docs/plan/plan.json. Yes or no for each of the others with an account, since nobody may see somebody else's phones.
create function public.who_hears_of_list() returns table (member_id uuid, hears boolean)
language sql stable security definer set search_path = '' as $$
  select other.id, exists (select from public.phones as phone where phone.member_id = other.id and phone.wants_list)
    from public.members as me
    join public.members as other on other.household_id = me.household_id and other.id <> me.id and other.user_id is not null
    where me.user_id = auth.uid()
$$;

revoke execute on function public.who_hears_of_list from public, anon, authenticated, service_role;
grant execute on function public.who_hears_of_list to authenticated;
