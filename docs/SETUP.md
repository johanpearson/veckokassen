# Det här gör Johan själv

Klistra aldrig in lösenord eller nycklar i en chatt. De ska direkt in i Supabase eller GitHub.

1. **GitHub:** repot finns. Under Settings, Pages: välj GitHub Actions som källa.
   - Regeln för `main` kräver en PR, grön `check` och ett resultat från CodeQL. Slå därför på CodeQL (Default setup) under Settings, Advanced Security. Utan det går ingen PR att merga.
   - En PR som pushades innan CodeQL slogs på behöver en ny commit för att skannas.
2. **Supabase:** skapa ett gratisprojekt i en EU-region. Högst två projekt kan vara aktiva på gratisnivån, så pausa eller ta bort ett gammalt om det behövs. Kontrollera innehållet först, borttagning går inte att ångra.
3. **Inloggning i Supabase Auth:** låt e-post och lösenord vara på, stäng av kravet på bekräftelsemejl och sätt minsta längd på lösenord till 10. Ingen mejltjänst behövs, och alla adresser fungerar (live.se, hotmail och så vidare).
4. **Adresser i Supabase Auth:** lägg in appens adress på GitHub Pages som Site URL och tillåten omdirigering.
5. **GitHub, Settings, Secrets and variables, Actions:**

| Namn | Typ | Vad |
|---|---|---|
| `VITE_SUPABASE_URL` | variable | projektets adress |
| `VITE_SUPABASE_KEY` | variable | den publika nyckeln |
| `SUPABASE_SECRET_KEY` | secret | nyckeln med full åtkomst, bara för jobben |
| `SUPABASE_ACCESS_TOKEN` | secret | för migrationer från CI |
| `SUPABASE_DB_PASSWORD` | secret | för migrationer från CI |
| `SUPABASE_PROJECT_REF` | variable | projektets id |

6. **Första hushållet:** skapa ditt konto i appen och kör sedan skriptet från issue 6 som gör dig till ägare. Resten av familjen bjuder du in med länk.

Glömt lösenord: ägaren sätter ett nytt åt personen via Supabase.

Steg 1 räcker för att börja. Resten behövs till issue 6, inloggningen.
