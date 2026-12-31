# ReceptAPI (receptapi.se)

Granskad 24 december 2026. Johan läste [villkoren](https://receptapi.se/villkor), som gäller från 11 december 2026, och [priserna](https://receptapi.se/priser) i sin webbläsare och skickade texten till Claude. Claude fick själv svar 429 från sajtens robotspärr på fyra sidor, även `robots.txt`, och slutade där. Johan skickade också API-beskrivningen, `openapi.json` version 1.0.0, samma dag. Claude har läst den. Provet i #62 hämtade 20 recept samma dag.

**Rekommendation: ja, på gratisnivån och med kraven nedan.** Det är ett API som är gjort för appar, och villkoren tillåter det vi behöver.

**Johans svar:** ja, 24 december 2026. Efter provet svarade Johan ja igen, till alla källor som ReceptAPI har. Det gäller även recept från Köket, ICA och Arla, eftersom appen är privat och inte kommersiell. Vi hämtar fortfarande inget direkt från de sajterna.

## Resultat av provet

- Anropen från Supabase fungerar. Robotspärren stoppade inget av de 24 anropen.
- 278 rader lästes: 248 säkra, 30 osäkra och 0 felaktiga. Johan gick igenom alla.
- Källorna var tasteline.com (8 recept), koket.se (6), ica.se (4), arla.se (1) och coop.se (1).
- 2 av 20 recept saknade tid. Alla hade portioner.
- `category=huvudratt` räcker inte för att sålla. Taggarna godis och cupcakes förekom.
- Provet räknade inte hur många recept som hade minst en osäker rad. Sådana recept föreslås inte.

## Svar på våra frågor

| Fråga | Svar |
|---|---|
| Får appen hämta recept automatiskt? | Ja, via API:t och inom nivåns gräns (punkt 3). |
| Får vi spara recept? | Ja, dem som någon har valt, "till exempel i en veckoplan, bland favoriter, i en inköpslista". Appen räknar ett recept som valt när det ligger i en vecka, även om appen fyllde veckan, eller har ett hjärta eller en anteckning. Det gäller så länge vi har en aktiv nyckel, och gratisnyckeln räknas (punkt 5). |
| Får vi spara recept som ingen har valt? | Bara som cache i högst 30 dagar. Att hämta och lagra dem i förväg är förbjudet (punkt 5). |
| Vad kostar det? | 0 kr för 100 anrop per dag. Nästa nivå kostar 490 kr per månad plus moms och är inte aktuell. |
| Varifrån kommer recepten? | Från "publika receptkällor". Källan anges per recept (punkt 6). Villkoren säger inte att källorna har gett tillstånd. |

## Krav på appen

1. Texten "Data från ReceptAPI – receptapi.se" syns där recepten används, med länk. Receptets egen källa syns också (punkt 3 och 4).
2. Förslag hämtas när någon planerar. Vi bygger aldrig upp en egen bank (punkt 3 och 5).
3. Ett recept som ingen har valt raderas senast efter 30 dagar.
4. Minst en gång i veckan hämtas listan över borttagna recept. Sparat innehåll för dem raderas inom 30 dagar från borttagningen. Namnet får vara kvar (punkt 5). Jobbet `radera-borttagna-recept` gör det.
5. Upphör nyckeln raderas allt från ReceptAPI inom 30 dagar (punkt 5). `docs/SETUP.md` säger hur.
6. Nyckeln ligger bara i Supabase och får inte delas (punkt 2). Anropen går via en edge function.
7. Svaren kan ha en osynlig märkning i typografin och i taggarnas ordning, som vi inte får ta bort (punkt 3). Spara därför texten precis som den kom, och spara tolkningen bredvid.
8. Inga recept därifrån i repot, inte heller i tester. Exemplen är påhittade.
9. Inga personuppgifter i anropen (punkt 12).

## Så fungerar API:et

Enligt `openapi.json`. Sökning på kategori, tagg, ingrediens och fritext är provad, och att hämta ett recept.

| Fråga | Svar |
|---|---|
| Hur söker man på mattyp? | `GET /recipes` tar `category` (exempel `huvudratt`), `tag` (exempel `vegetariskt`) och `ingredient` (exempel `kyckling`). Beskrivningen räknar inte upp vilka värden som finns. |
| Hur söker man på ingrediens? | `ingredient` med ingrediensens korta namn, som finns i `GET /ingredients`. `q` söker fritt i titel, beskrivning, taggar och ingredienser. Varje mattyp utom vego har flera sökord, och slumpen väljer ett. Räcker träffarna inte söker appen också på det vanligaste. Varor som inte är provade som `ingredient` söks med `q`, eftersom ett nej på en sökning stänger av källan. Det gäller också det som hushållet har skrivit under Behöver ätas upp: då skickas varans namn, till exempel purjo, och inget annat om hushållet. |
| Hur söker man på tid? | Det går inte. `total_minutes` ska stå i träffarna, så appen får sålla själv. En del recept saknar tid. |
| Vad har ett recept? | Titel, portioner, tid, svårighet, kategori, kök, taggar, allergener, näring, källa med namn och länk, steg och ingredienser. Varje ingrediens har originalraden (`raw_text`), sin plats (`position`, den första är 0) och deras egen tolkning. |
| Hur många anrop kräver en planering? | Ett per sökning, med högst 100 träffar, och ett per recept, eftersom träffarna saknar ingredienser. Appen gör högst 15 anrop per gång: upp till tre sökningar på mattyper och två på varor, och sedan recept tills så många går att föreslå som fattas till veckan och bytena, högst tolv och två till varje vara. Appen frågar när hushållet har färre än tolv recept som följer valen, färre än sex nya, för få av en vald mattyp, eller färre än två till en vara som behöver ätas upp. Någon kan också be om en omgång till med Hitta fler på nätet, inom samma gräns. Startpaketet är reserv och räknas inte. Det gör inte heller de fyra senaste veckornas recept. Med högst 90 anrop per dag räcker det till sex planeringar om dagen för alla hushåll tillsammans. Resten är till för listan över borttagna recept. |
| Hur märks borttagna recept? | `GET /recipes/removed?since=` ger listan. Ett borttaget recept svarar 410. `since` är en tidpunkt, till exempel `2026-11-01T00:00:00Z`. Listan har den äldsta borttagningen först och ger 100 rader åt gången, eller upp till 1 000 med `limit`. Jobbet hämtar högst tio sidor. Går svaret inte att läsa blir jobbet rött och inget raderas. |
| Hur märks gränsen? | Svar 429. `x-ratelimit-remaining` säger hur många anrop som är kvar. Saknas den är det troligen robotspärren. |

Nyckeln skickas i `x-api-key`. Bilderna är AI-genererade och används inte, eftersom appen ritar tallrikar.

## Allergier

Allergenerna räknas ut automatiskt, är inte kontrollerade och kan vara fel (punkt 7). De får därför aldrig visa att ett recept är säkert. Vår egen kontroll av ingredienserna gäller, och deras uppgift får bara utesluta fler recept. Visar vi deras allergener krävs en reservation.

## Risker

- **Källorna.** Villkoren har en rutin för rättighetsinnehavare som vill få bort recept. Det kan betyda att källorna inte har tillfrågats, och 11 av 20 recept i provet kom från sajter som Johan har sagt nej till att hämta från direkt. Johan känner till det och har sagt ja ändå. Vill en källa inte vara med stänger vi av den.
- **Beroendet.** En person driver tjänsten, utan garanti på gratisnivån. Villkor och gränser kan ändras med 30 dagars varsel. Startpaketet, länkar och egna recept ska därför alltid räcka för en vecka.
- **Robotspärren.** Den släppte igenom provets anrop från Supabase. Stoppas anropen senare frågar vi ReceptAPI och går inte runt spärren.
- **Gränsen.** 100 anrop per dag delas av alla hushåll. En planering kräver högst 15, se tabellen ovan. Databasen räknar 15 varje gång, även när färre behövs.
