# Priser och kampanjer från butiker: Primat (primat.nu)

Granskad 24 december 2026, efter Johans fråga i #51 om vi kan hämta riktiga priser. Claude har läst [villkoren](https://primat.nu/villkor) (uppdaterade samma dag), [nivåerna](https://primat.nu/data), [API-beskrivningen](https://primat.nu/api) och robots.txt, och ställt en fråga om vilka butiker som finns på en ort. Provet i #78 hämtade 331 rader samma dag.

**Rekommendation: ja, på gratisnivån och med kraven nedan.** Primat har ICA, City Gross och Lidl i ett API som är gjort för appar. Då behöver vi inte hämta från butikernas egna sajter.

**En sida nekade oss.** `primat.nu/butik/` svarade 403, och då slutade vi läsa sidorna. API:t är en annan väg, som villkoren hänvisar program till.

**Johans svar:** ja, 24 december 2026, på samma villkor som [ReceptAPI](receptapi.md): appen är privat och inte kommersiell, och vi använder gratisnivån. Efter provet svarade Johan ja igen, 25 december 2026, och lade till Coop.

## Resultat av provet

Provet sökte 20 varor hos ICA, City Gross och Lidl. Inget sparades.

- Anropen från Supabase fungerar. Inget av de 69 anropen nekades.
- ICA och City Gross: 19 säkra och 1 fel vara i varje butik.
- Lidl: 3 säkra, 8 osäkra, 8 som inte fanns och 1 fel. Primat har mest erbjudanden för Lidl. Coop var inte med, men de Coop-butiker det gäller är märkta på samma sätt.
- 33 av 331 rader hade en kampanj, och 14 av dem ett slutdatum. Ett hämtat pris får därför inte användas länge.
- 16 rader hade ett lägsta pris som kräver kort eller flera köp. Reglerna för dem står i beslutet D-prisval.
- 317 rader hade streckkod.
- Att söka på alla varor varje gång ger fler rader än gratisnivån tillåter. Varje vara kopplas därför en gång och slås sedan upp.

## Svar på våra frågor

| Fråga | Svar |
|---|---|
| Får appen hämta priser automatiskt? | Ja, via API:t. "Appar och skript som hämtar data gör det genom API:t, inte genom att läsa sidorna." |
| Får vi spara priserna? | Ja, för eget bruk. "Dit räknas en app som visar priserna för sina användare, så länge den inte lämnar dem vidare som dataset, spegel eller API." |
| Vad kostar det? | 0 kr för 60 anrop i minuten och 2 000 rader om dagen. En rad är en vara i en butik. Nästa nivå kostar 249 kr i månaden plus moms och är inte aktuell. |
| Räcker det? | Ja, om varorna slås upp på streckkod: högst en rad per vara och butik, alltså omkring 850 rader för 170 varor i fem butiker. Butikernas kampanjer kommer till, se [Hämtning av priser](#hämtning-av-priser). |
| Vilka butiker finns? | De butiker som Johan handlar i finns med. ICA och City Gross har hela sortimentet. Lidl och Coop har främst erbjudanden. |
| Finns kampanjer? | Ja: ordinarie pris, kampanjpris, medlemspris och flerköp, med giltighetstid. |

## Krav på appen

1. Texten "Prisdata från primat.nu" med länk syns där priserna visas.
2. Priserna ligger i Supabase bakom inloggning, aldrig i repot, i tester eller i byggda filer.
3. Nyckeln ligger bara i Supabase eller GitHub Secrets. Johan skapar den själv på primat.nu, eftersom den hör till en mejladress.
4. Vi läser aldrig sidorna på primat.nu med ett program.
5. Saknas ett pris används det som hushållet själv har rättat, annars det uppskattade (BR-6-C).
6. Sökningen efter varor använder högst 1 500 av dagens 2 000 rader. Databasen räknar 8 rader per sökning innan de hämtas, så i verkligheten blir det färre. Priserna räknas i samma summa och går först måndag och torsdag, och de extra dagarna om en butik väntar på kampanjer. De får använda högst 1 900 rader, eftersom Primat svarar 429 över 2 000.
7. Svarar Primat med 401, 403, 429 eller något annat mellan 400 och 499 räknas det som ett nej. Då stoppas alla frågor tills Johan öppnar igen, se [SETUP.md](../SETUP.md). Undantagen är 400, 404 och 422, som betyder att just den frågan var fel.

## Hämtning av priser

Beskrivet i #81 efter [API-beskrivningen](https://primat.nu/api) och [kontraktet](https://primat.nu/api/v3/openapi.json), lästa 25 december 2026.

- **Tider.** Dagens priser finns 05.30 för City Gross och Lidl, och 07.30 för ICA och Coop. På måndagar kommer Coop först 11.00. Svensk tid.
- **Rader.** Kopplade varor slås upp med `/batch`, och en vara som butiken inte har kostar inget. När appen kopplar själv används fler rader, omkring 125 i varje butik med hela sortimentet och färre i de andra. Har två hushåll samma butik men olika varor blir det fler. Raderna tas från samma 1 900 rader, så kampanjerna kan oftare behöva de extra dagarna. Kampanjerna hämtas med `/prices?offers=1` och kostar en rad var. Primat skriver att de flesta butiker med hela sortimentet har 200 till 1 500 kampanjer. Jobbet svarar med hur många rader det använde (`rows`) och hur många butiker som saknar kampanjer (`waiting`).
- **Extra dagar.** Första körningen, 26 december 2026, sparade priser för tre butiker och använde alla 1 900 rader utan att bli klar. Måndag och torsdag hämtas därför allt, och tisdag, onsdag och fredag bara de butiker som väntar. Den som väntat längst går först. De extra dagarna tas en butik i taget, så att den får alla rader som är kvar. Att raderna tar slut är inget fel. Kräver en enda butik mer än 1 900 rader, alltså kopplade varor och kampanjer tillsammans, blir den aldrig klar och tar raderna från de andra. Då är `waiting` aldrig 0.
- **Andra märken.** `category` är kedjans egen hylla och samma i kedjans alla butiker. En kampanj används bara om den ligger på samma hylla som det kopplade och har varans alla ord i namnet. Har kedjan inget kopplat för en vara hittas inga kampanjer på den.
- **Andra märken när appen har kopplat.** En automatisk koppling ger bara en hylla när ingen har godkänt något för varan i kedjan. Det gäller även Lidl och Coop sedan 30 december 2026, eftersom hushållet inte längre godkänner varorna där.
- **Flerköp.** I butiker med mest erbjudanden kan "2 för 33 kr" ha kampanjpriset 16,5 utan antal. Då säger bara kampanjtexten vad som krävs. "Gäller endast online" i kampanjtexten betyder att priset inte gäller i butiken. En sådan kampanj används inte för ett annat märke, men texten sparas om varan är kopplad.
- **Slutdatum.** Primat kallar det kampanjens sista dag men säger inte vilken tidszon det har. Vi använder dagen som den är skriven, och kampanjen gäller hela den dagen.
- **Varor från recepten.** Tillagt 26 december 2026 i #126. Kvällsjobbet söker varorna i den här och nästa veckas recept före resten av prislistan, även de som vi inte har ett eget pris på. Då skickas varans namn i receptet till Primat, men inget om hushållet eller receptet. Sökningarna ryms i samma 1 500 rader. Säkra och godkända träffar slås sedan upp med de andra varorna.
- **Bevakade varor.** Tillagt 27 december 2026 i #138. Varans namn skickas till Primat, även när hushållet har skrivit det självt, men inget om hushållet. Ett hushåll kan bevaka högst 30 varor. Databasen stoppar fler.
  - Sökningen räknas som 8 rader per vara och butik, en gång. I fem butiker är det högst 1 200 rader, inom de 1 500 för sökningar. De går före de andra sökningarna.
  - Uppslaget kostar högst en rad per vara och butik, alltså högst 150 rader i fem butiker av dagens 1 900.
  - Kampanjer på andra märken kostar inget extra. Jobbet hämtar redan butikens alla kampanjer och sparar nu även dem som ligger på en bevakad varas hylla.
  - En vara som inte längre bevakas behåller sin koppling och slås upp som förut.

- **Hushåll utan butikernas priser.** Tillagt 27 december 2026 i #142. Den som driver appen slår på och av priserna för varje hushåll, och nya hushåll har dem avstängda. Avstängt frågar vi inte Primat om hushållets butiker eller varor, och hushållet kan inte leta butiker. Har ett annat hushåll samma butik hämtas den för det hushållets varor.

## Risker

- **Gratisnivån.** Den gäller "utveckling, test och enklare appar". Nivån för 249 kr beskrivs som den för "appar i drift mot användare". En app för en familj bör räknas som enklare, men Primat har inte bekräftat det. Säger de nej slutar vi, eftersom appen ska vara gratis i drift.
- **Källorna.** Primat samlar in priserna från kedjorna. Villkoren säger inte att kedjorna har gett tillstånd. Det är samma sorts risk som med ReceptAPI.
- **Beroendet.** Tjänsten är under utveckling och kan ändras. De uppskattade priserna gör att appen fungerar utan den.
- **Fel vara.** Appen kopplar säkra träffar själv i alla butiker, så några priser blir fel tills någon väljer rätt produkt i listan. I provet var 19 av 20 rätt i ICA och City Gross. I Lidl var 3 av 20 säkra och 1 fel. Johan sa ja till risken 26 december 2026, och 30 december 2026 även för Lidl och Coop. Osäkra träffar används inte.

## Andra källor

| Källa | Bedömning |
|---|---|
| ICA direkt | Nej. ICA nekade oss förut, se [ica.md](ica.md). |
| Coop direkt | Nej. Innehållet "får inte lagras, kopieras, mångfaldigas eller på annat sätt utnyttjas utan Coops föregående och skriftliga tillåtelse" ([om webbplatsen](https://www.coop.se/Globala-sidor/Om-webbplatsen/webbplatsen/)). |
| Lidl och City Gross direkt | Inte avgjort. robots.txt för [Lidl](https://www.lidl.se/robots.txt) och [City Gross](https://www.citygross.se/robots.txt) förbjuder inte varusidorna. Vi hittade inga villkor som svarar på frågan. Behövs inte om vi använder Primat. |
| Matpriskollen | Nej. Punkt 4.3 och 11.1 i [villkoren](https://matpriskollen.se/allmanna-villkor-matpriskollen) förbjuder kopiering av data, och robots.txt stänger `/api`. |
| Matmoms | Nej. Enligt [startsidan](https://matmoms.se/) finns bara ICA, Coop och Willys. |
| Matindex | Inte granskad. [robots.txt](https://matindex.se/robots.txt) stänger ute Claudes robot. |
