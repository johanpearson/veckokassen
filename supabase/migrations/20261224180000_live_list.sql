-- Tells a household's phones that something behind its shopping list has changed, so that they fetch it again.
-- Not Supabase's "Postgres Changes": it sends removed rows to everyone who listens, without asking the row rules.

-- Every account has a topic of its own, named by its id. No rule for insert, so only the database can send.
create policy "Accounts hear what is sent to them" on realtime.messages
  for select to authenticated using (extension = 'broadcast' and (select realtime.topic()) = (select auth.uid())::text);

-- Security definer, because nobody may send themselves. Says only which table, so there is nothing in it to leak.
-- realtime.send turns its own errors into warnings, so a change is saved even when nobody can be told.
create function private.tell_household() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}', tg_table_name, user_id::text, true)
    from public.members where household_id = coalesce(new.household_id, old.household_id) and user_id is not null;
  return null;
end
$$;
revoke execute on function private.tell_household from public;

create trigger tell_household after insert or update or delete on public.checked_items
  for each row execute function private.tell_household();
create trigger tell_household after insert or update or delete on public.week_recipes
  for each row execute function private.tell_household();
create trigger tell_household after insert or update or delete on public.week_plans
  for each row execute function private.tell_household();
-- A new recipe is in no week yet, and a removed one leaves week_recipes. Saving new ingredients also updates the recipe.
create trigger tell_household after update on public.recipes
  for each row execute function private.tell_household();
