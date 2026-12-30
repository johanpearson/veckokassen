-- Gör ett konto till ägare av ett nytt hushåll. Kör i Supabase under SQL Editor.
-- Byt DITT-KONTO-ID mot id:t som appen visar när du är inloggad utan hushåll.
-- Hushållet får butikernas priser. De som bjuds in i appen får dem först när du slår på dem under Hushåll i appen.
-- Hushållet får inte guiden, som är för dem som bjuds in.
-- Använd inte e-postadressen för att hitta kontot. Den är inte kontrollerad, så någon annan kan ha registrerat den.
with household as (
  insert into public.households (has_store_prices, guide) values (true, null) returning id
)
insert into public.members (household_id, user_id, age_group, portion_factor, is_owner, start_tab)
select id, 'DITT-KONTO-ID', 'adult', 1, true, 'home' from household;
