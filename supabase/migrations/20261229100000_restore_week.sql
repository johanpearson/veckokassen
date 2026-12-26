-- For "Ångra" after the week was cleared. The recipes come back in the same order, which is by added_at, and with the same choices of lunch boxes.
grant insert (added_at, lunchboxes) on public.week_recipes to authenticated;
