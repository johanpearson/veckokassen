-- "Räcker dagens hämtningar?" in Hushåll i appen, see BR-21-D. The households share the rows and the calls.

-- The rows are counted together with those of the searches, so the latest fetch of prices has its own.
alter table private.primat add column prices_at timestamptz, add column price_rows integer not null default 0, add column rows_before_prices integer not null default 0;

-- The same as before, with the new columns. A visit that found nothing to fetch, or was cut off, leaves the latest fetch as it was.
create or replace function public.claim_primat_prices() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date;
  rows_left integer;
  state private.primat;
begin
  select * into state from private.primat for update;
  if state.refused_status is not null then return jsonb_build_object('status', 'refused'); end if;
  if state.busy_until > now() then return jsonb_build_object('status', 'busy'); end if;
  rows_left := 1900 - case when state.day = today then state.rows else 0 end;
  if rows_left <= 0 then return jsonb_build_object('status', 'usedUp'); end if;
  update private.primat set day = today, prices_on = today, rows = 1900, busy_until = now() + interval '150 seconds', rows_before_prices = 1900 - rows_left where is_only_row;
  return jsonb_build_object('status', 'free', 'rows', rows_left);
end
$$;
create or replace function public.release_primat_prices(rows_left integer, refused_status integer default null) returns void
language sql security definer set search_path = '' as $$
  update private.primat as state set
      busy_until = null,
      rows = visit.rows,
      prices_at = case when visit.rows > state.rows_before_prices then now() else state.prices_at end,
      price_rows = case when visit.rows > state.rows_before_prices then visit.rows - state.rows_before_prices else state.price_rows end,
      refused_status = coalesce(state.refused_status, release_primat_prices.refused_status)
    from (select primat.rows - greatest(release_primat_prices.rows_left, 0) as rows from private.primat) as visit
    where state.is_only_row
$$;

-- Only sums for the whole app. The wares are those of the app's own price list, which the database does not have.
create function public.api_usage(wares text[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  -- Both sources' days start at midnight UTC.
  today date := (now() at time zone 'utc')::date;
begin
  if not public.runs_app() then
    raise insufficient_privilege using message = 'Only whoever runs the app sees the usage';
  end if;
  return jsonb_build_object(
    'primat', (select jsonb_build_object('pricesAt', prices_at, 'priceRows', price_rows, 'refusedStatus', refused_status) from private.primat),
    'receptApi', (select jsonb_build_object('calls', case when day = today then calls else 0 end, 'refusedStatus', refused_status) from private.receptapi),
    'storesWaiting', (select count(*) from private.stores_waiting(today)),
    'searchesLeft', (select count(*) from public.wares_to_search(api_usage.wares))
  );
end
$$;
revoke execute on function public.api_usage from public, anon, authenticated, service_role;
grant execute on function public.api_usage to authenticated;
