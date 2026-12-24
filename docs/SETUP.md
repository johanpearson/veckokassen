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
   | `SUPABASE_SECRET_KEY` | secret | nyckeln med full åtkomst, bara för jobben. **Lägg inte in den än.** Inget jobb använder den. Den issue som behöver den säger till. |

   Ändrar du ett värde senare: kör Deploy igen under Actions, så att appen byggs om.

7. **Första hushållet:** gör det på datorn, då är id:t lätt att kopiera.
   1. Öppna appen och skapa ditt konto. Appen visar ditt konto-id.
   2. Öppna SQL Editor i Supabase och klistra in [create-household.sql](../supabase/scripts/create-household.sql).
   3. Byt `DITT-KONTO-ID` mot ditt id och kör.
   4. Välj Försök igen i appen. Den visar "Ditt hushåll: 1 person".

   Resten av familjen bjuder du in med länk, i etapp 2.

8. **Nyckel till ReceptAPI:** behövs för #62, inte för att publicera appen.
   1. Öppna [prissidan](https://receptapi.se/priser), välj Hämta gratisnyckel och kopiera nyckeln.
   2. Öppna projektet i Supabase, sedan Edge Functions i menyn till vänster och Secrets.
   3. Skriv `RECEPTAPI_KEY` som namn, klistra in nyckeln som värde och spara.

   Lägg den inte i GitHub. Då når den inte funktionen som ska använda den. Tror du att någon annan har sett nyckeln: skapa en ny under Konto hos ReceptAPI, så slutar den gamla att gälla.

Glömt lösenord: ägaren sätter ett nytt åt personen via Supabase.

Alla steg utom 7 och 8, och utom `SUPABASE_SECRET_KEY` i steg 6, måste vara gjorda innan appen kan publiceras. Bygget stoppas om adressen eller den publika nyckeln saknas.
