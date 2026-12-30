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
   | `SUPABASE_SECRET_KEY` | secret | nyckeln med full åtkomst, bara för jobben. Börjar med `sb_secret_`. Finns under Project Settings, API Keys. Behövs innan jobben Radera borttagna recept, Hämta priser och Sök varor körs, annars blir de röda. |

   Ändrar du ett värde senare: kör Deploy igen under Actions, så att appen byggs om.

7. **Första hushållet:** gör det på datorn, då är id:t lätt att kopiera.
   1. Öppna appen och skapa ditt konto. Appen visar ditt konto-id.
   2. Öppna SQL Editor i Supabase och klistra in [create-household.sql](../supabase/scripts/create-household.sql).
   3. Byt `DITT-KONTO-ID` mot ditt id och kör.
   4. Välj Försök igen i appen. Den öppnas på Hem, och under fliken Hushåll är du den enda medlemmen.

   Resten av familjen bjuder du in i appen: tryck på fliken **Hushåll** och sedan på **Bjud in**.

   **Bjuda in andra hushåll:** gör ditt konto till det som driver appen. Gör det innan du bjuder in någon, då finns bara ditt hushåll.
   1. Kör i SQL Editor: `select user_id, name from public.members where is_owner;`. Du ska få en rad, och `user_id` är ditt konto-id. Får du flera rader: ange ditt namn under Min profil och välj raden först när du är säker på vilken som är din.
   2. Klistra in [set-app-runner.sql](../supabase/scripts/set-app-runner.sql), byt `DITT-KONTO-ID` mot ditt id och kör.
   3. Öppna Min profil i appen. Nu finns raden **Hushåll i appen**, och där bjuder du in. Ett nytt hushåll har bara uppskattade priser. I samma vy slår du på och av butikernas priser för varje hushåll. Fråga Primat om gratisnivån räcker för fler än er innan du slår på dem för någon annan.

   Byter du konto: kör `delete from private.app_runners;` och sedan skriptet igen.

8. **ReceptAPI, bara om källan ska användas:**
   1. Skaffa en gratisnyckel på receptapi.se.
   2. Öppna Edge Functions, Secrets i Supabase.
   3. Lägg till `RECEPTAPI_KEY` med nyckeln som värde. Funktionerna läser den direkt, inget behöver publiceras om.

   Nyckeln ska inte ligga i GitHub. Appen behöver den aldrig.

   Källan är avstängd från början. Så slår du på den första gången:
   1. Öppna Actions i GitHub, välj Radera borttagna recept och tryck på Run workflow. Den ska bli grön. Då fungerar nyckeln till databasen.
   2. Slå på källan med raden nedan och hämta recept genom att öppna Hitta recept för en tom vecka.
   3. Kör Radera borttagna recept igen. Först nu frågar jobbet ReceptAPI. Den ska bli grön, och Hushåll i appen ska visa dagens datum. Blir den röd: stäng av källan och skicka svaret, till exempel `failed`, till Claude.

   Kör i SQL Editor:
   - Slå på: `update private.receptapi set is_on = true where is_only_row;`
   - Stäng av: `update private.receptapi set is_on = false where is_only_row;`
   - Ta bort hämtade recept som ingen har valt: `select private.remove_unchosen_recipes(interval '0 days');` Annars ligger de kvar bland förslagen i upp till 30 dagar.

   Jobbet Radera borttagna recept körs varje natt och frågar ReceptAPI minst en gång i veckan vad de har tagit bort. Misslyckas det blir det rött i GitHub och försöker igen nästa natt. Hushåll i appen visar när det senast lyckades, och säger till om det är mer än åtta dagar sedan. GitHub kan stänga av jobbet om ingen ändrar i repot på länge, och då blir inget rött. Slå på det igen under Actions. Villkoren ger oss 30 dagar. Går det inte att rätta i tid, radera allt med raden nedan. Jobbet fortsätter även när källan är avstängd, så länge något därifrån är sparat.

   Upphör nyckeln, eller vill du sluta med ReceptAPI: `select private.remove_everything_from_receptapi();` Det stänger av källan och raderar alla recept därifrån i alla hushåll, även hjärtan och anteckningar på dem. Det går inte att ångra. Kör raden en gång till efter en minut, så att inget som höll på att hämtas blir kvar. Den ska då svara 0. Startpaketet och era egna recept är kvar.

   Säger appen att ReceptAPI har sagt nej? Då görs inga fler försök. Se svarskoden: `select refused_status from private.receptapi;`. 401 betyder att nyckeln är fel, 429 att robotspärren stoppade oss. Vid 429 frågar du ReceptAPI innan du öppnar igen: `update private.receptapi set refused_status = null where is_only_row;`.

9. **Primat, bara om riktiga priser ska användas:**
   1. Logga in på [primat.nu/data](https://primat.nu/data) och tryck på Skapa nyckel. Stanna på gratisnivån. En nyckel som skapas utan inloggning slutar gälla efter sju dagar om den inte bekräftas.
   2. Lägg till `PRIMAT_API_KEY` på samma ställe som `RECEPTAPI_KEY`.
   3. Två jobb i GitHub sköter resten. **Sök varor** körs varje kväll tills allt är sökt. **Hämta priser** körs måndag och torsdag och hämtar priset på de produkter som appen har kopplat eller som ni har valt i listan. Räcker inte dagens rader fortsätter det tisdag, onsdag och fredag. Då söks inga varor förrän det har körts. Vill du inte vänta: öppna Actions, välj jobbet och tryck på Run workflow. Svaret säger hur många butiker (`saved`, `failed`) och rader (`rows`) det blev och hur många butiker som saknar kampanjer (`waiting`), eller hur många sökningar som är kvar (`left`).
   4. Blir ett jobb rött står orsaken i `problem`: `noKey` (nyckeln saknas), `refused` (se nästa punkt), `busy` (någon annan frågade, kör igen) eller `failed` (en butik svarade inte, de andra är sparade). `usedUp` (dagens rader räckte inte) gör inte jobbet rött, eftersom det fortsätter en annan dag. GitHub kan stänga av jobben om ingen ändrar i repot på länge. Våra butiker visar när priserna senast hämtades.
   5. Säger appen att Primat har sagt nej? Då görs inga fler försök. Se svarskoden i SQL Editor: `select refused_status from private.primat;`. 401 betyder att nyckeln är fel, 429 att gränsen är nådd. Rätta orsaken och öppna sedan igen: `update private.primat set refused_status = null where is_only_row;`.

10. **Notiser, bara om appen ska kunna skicka dem:** nyckeln består av två halvor. Den hemliga ska bara ligga i Supabase, den publika byggs in i appen.
    1. Öppna appen på datorn, öppna webbläsarens konsol med F12 och klistra in raderna nedan. De skapar nyckeln i din webbläsare och skickar den ingenstans. Chrome kan be dig skriva `allow pasting` eller `tillåt inklistring` först.

       ```js
       const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
       console.log("PUSH_KEY\n" + JSON.stringify(await crypto.subtle.exportKey("jwk", privateKey)));
       console.log("VITE_PUSH_KEY\n" + btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey("raw", publicKey)))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", ""));
       ```

    2. Lägg till `PUSH_KEY` på samma ställe som `RECEPTAPI_KEY`. Värdet är hela raden, från `{` till `}`.
    3. Lägg till `VITE_PUSH_KEY` i GitHub som variable, på samma ställe som `VITE_SUPABASE_KEY`. Kör sedan Deploy under Actions, så att reglaget syns i Min profil.
    4. Notiserna om nedsatta varor skickas sist i jobbet **Hämta priser**. Svaret säger hur många mobiler som fick en (`sent`), togs bort (`removed`) och misslyckades (`failed`). `noKey` betyder att `PUSH_KEY` saknas.

    Notiser om inköpslistan skickas av `meddela-listan` med samma nyckel, när någon i hushållet trycker på Meddela.

    Behåll båda värdena som de är. Byter du dem måste alla slå av och på notiserna igen.

Glömt lösenord: ägaren sätter ett nytt åt personen via Supabase.

Alla steg utom 7, 8, 9 och 10 måste vara gjorda innan appen kan publiceras. Bygget stoppas om adressen eller den publika nyckeln saknas.
