# Det här gör Johan själv

Klistra aldrig in lösenord eller nycklar i en chatt. De ska direkt in i Supabase eller GitHub.

1. **GitHub:** repot finns. Under Settings, Pages: välj GitHub Actions som källa.
   - Regeln för `main` kräver en PR, grön `check` och ett resultat från CodeQL. Slå därför på CodeQL (Default setup) under Settings, Advanced Security. Utan det går ingen PR att merga.
   - En PR som pushades innan CodeQL slogs på behöver en ny commit för att skannas.
2. **Supabase:** skapa ett gratisprojekt i en EU-region. Högst två projekt kan vara aktiva på gratisnivån, så pausa eller ta bort ett gammalt om det behövs. Kontrollera innehållet först, borttagning går inte att ångra. Slå på Data API, men låt inte nya tabeller få rättigheter automatiskt. Migrationerna sätter dem.
3. **Supabase, Project Settings, Integrations, GitHub:** välj repot, Working directory `.`, Production branch `main` och slå på Deploy to production. Då körs nya migrationer, och funktionerna i `supabase/config.toml` publiceras, när en PR mergas till `main`. Låt Automatic branching vara av, så att PR:er aldrig når Supabase.
4. **Inloggning i Supabase Auth:** låt e-post och lösenord vara på, stäng av kravet på bekräftelsemejl och sätt minsta längd på lösenord till 10. Ingen mejltjänst behövs, och alla adresser fungerar (live.se, hotmail och så vidare).
5. **Adresser i Supabase Auth:** lägg in appens adress på GitHub Pages som Site URL och tillåten omdirigering.
6. **GitHub, Settings, Secrets and variables, Actions:**

   | Namn | Typ | Vad |
   |---|---|---|
   | `VITE_SUPABASE_URL` | variable | projektets adress, `https://<projektets id>.supabase.co`. Finns under Connect. |
   | `VITE_SUPABASE_KEY` | variable | den publika nyckeln, börjar med `sb_publishable_`. Finns under Project Settings, API Keys. |
   | `SUPABASE_SECRET_KEY` | secret | nyckeln med full åtkomst, bara för jobben. Behövs först i etapp 1. |

   Ändrar du ett värde senare: kör Deploy igen under Actions, så att appen byggs om.

7. **Första hushållet:** gör det på datorn, då är id:t lätt att kopiera.
   1. Öppna appen och skapa ditt konto. Appen visar ditt konto-id.
   2. Öppna SQL Editor i Supabase och klistra in [create-household.sql](../supabase/scripts/create-household.sql).
   3. Byt `DITT-KONTO-ID` mot ditt id och kör.
   4. Välj Försök igen i appen. Den visar "Ditt hushåll: 1 person".

   Resten av familjen bjuder du in i appen: tryck på **Vårt hushåll** på startsidan och sedan på **Bjud in**.

8. **ReceptAPI, bara om källan ska användas:**
   1. Skaffa en gratisnyckel på receptapi.se.
   2. Öppna Edge Functions, Secrets i Supabase.
   3. Lägg till `RECEPTAPI_KEY` med nyckeln som värde. Funktionerna läser den direkt, inget behöver publiceras om.

   Nyckeln ska inte ligga i GitHub. Appen behöver den aldrig.

   Källan är avstängd från början. Slå inte på den för familjen förrän #64 är klar. Kör i SQL Editor:
   - Slå på: `update private.receptapi set is_on = true where is_only_row;`
   - Stäng av: `update private.receptapi set is_on = false where is_only_row;`
   - Ta bort hämtade recept som ingen har valt: `select private.remove_unchosen_recipes(interval '0 days');` Annars ligger de kvar bland förslagen i upp till 30 dagar.

   Säger appen att ReceptAPI har sagt nej? Då görs inga fler försök. Se svarskoden: `select refused_status from private.receptapi;`. 401 betyder att nyckeln är fel, 429 att robotspärren stoppade oss. Vid 429 frågar du ReceptAPI innan du öppnar igen: `update private.receptapi set refused_status = null where is_only_row;`.

9. **Primat, bara om riktiga priser ska användas:**
   1. Logga in på [primat.nu/data](https://primat.nu/data) och tryck på Skapa nyckel. Stanna på gratisnivån. En nyckel som skapas utan inloggning slutar gälla efter sju dagar om den inte bekräftas.
   2. Lägg till `PRIMAT_API_KEY` på samma ställe som `RECEPTAPI_KEY`.
   3. Säger appen att Primat har sagt nej? Då görs inga fler försök. Se svarskoden i SQL Editor: `select refused_status from private.primat;`. 401 betyder att nyckeln är fel, 429 att gränsen är nådd. Rätta orsaken och öppna sedan igen: `update private.primat set refused_status = null where is_only_row;`.

Glömt lösenord: ägaren sätter ett nytt åt personen via Supabase.

Alla steg utom 7, 8 och 9 måste vara gjorda innan appen kan publiceras. Bygget stoppas om adressen eller den publika nyckeln saknas.
