-- The household's other phones hear of a new list, a new name and a removed list.
create trigger tell_household after insert or update or delete on public.lists
  for each row execute function private.tell_household();
