create type public.start_tab as enum ('home', 'list');

alter table public.members
  -- What the household sees instead of a number. null: the person has not given one.
  add column name text check (name = btrim(name) and char_length(name) between 1 and 40),
  -- Where the app opens. null: the person has joined but has not answered yet, so the app asks.
  -- Those who are members already are not asked.
  add column start_tab public.start_tab default 'home';
alter table public.members alter column start_tab drop default;

-- Members can change each other's age and portions, and a right to a column holds for every row they can change.
-- So nobody gets a right to these two, only to functions that change the own row. null when the account has no household.
create function public.save_my_name(name text) returns boolean
language sql security definer set search_path = ''
as $$ update public.members set name = nullif(btrim(save_my_name.name), '') where user_id = auth.uid() returning true $$;
create function public.save_my_start_tab(start_tab public.start_tab) returns boolean
language sql security definer set search_path = ''
as $$ update public.members set start_tab = save_my_start_tab.start_tab where user_id = auth.uid() returning true $$;
revoke execute on function public.save_my_name, public.save_my_start_tab from public, anon, service_role;
grant execute on function public.save_my_name, public.save_my_start_tab to authenticated;
