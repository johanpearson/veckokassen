-- The statistics can start over without anything being deleted, since the suggestions need the same history.

-- The first day that counts. null when everything does.
alter table public.households add column statistics_from date;

-- true when it is done. false when the caller does not own a household, or gives no day.
-- The phone's own day, like the days in the history.
create function public.reset_statistics(first_day date) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  household uuid := private.lock_owned_household();
begin
  update public.households set statistics_from = first_day where id = household and first_day is not null;
  return found;
end
$$;
revoke execute on function public.reset_statistics from public, anon, service_role;
grant execute on function public.reset_statistics to authenticated;
