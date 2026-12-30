-- The guide for a household that was started just now.
create type public.guide as enum (
  -- The steps, in order.
  'household', 'exclusions', 'recipes', 'stores', 'summary',
  -- The guide is done. What is left shows on Hem, until somebody closes that list.
  'left', 'closed'
);

alter table public.households
  -- null: from before the guide. They are not asked.
  add column guide public.guide,
  -- Somebody has answered that the household has no allergies. false also when nobody has answered.
  add column no_allergies boolean not null default false;
alter table public.households alter column guide set default 'household';

grant update (guide, no_allergies) on public.households to authenticated;

-- Otherwise the old answer would count again when the allergy is taken away.
create function private.forget_no_allergies() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.households set no_allergies = false where id = new.household_id and no_allergies;
  return null;
end
$$;
revoke execute on function private.forget_no_allergies from public;
create trigger forget_no_allergies after insert on public.exclusions
  for each row when (new.kind = 'allergy') execute function private.forget_no_allergies();
