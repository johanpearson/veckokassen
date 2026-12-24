# Priser och kampanjer från butiker: Primat (primat.nu)

Granskad 24 december 2026, efter Johans fråga i #51 om vi kan hämta riktiga priser. Claude har läst [villkoren](https://primat.nu/villkor) (uppdaterade samma dag), [nivåerna](https://primat.nu/data), [API-beskrivningen](https://primat.nu/api) och robots.txt, och ställt en fråga om vilka butiker som finns på en ort. Inga priser är hämtade.

**Rekommendation: ja, på gratisnivån och med kraven nedan.** Primat har ICA, City Gross och Lidl i ett API som är gjort för appar. Då behöver vi inte hämta från butikernas egna sajter.

**En sida nekade oss.** `primat.nu/butik/` svarade 403, och då slutade vi läsa sidorna. API:t är en annan väg, som villkoren hänvisar program till.

**Johans svar:** ja, 24 december 2026, på samma villkor som [ReceptAPI](receptapi.md): appen är privat och inte kommersiell, och vi använder gratisnivån.

## Svar på våra frågor

| Fråga | Svar |
|---|---|
| Får appen hämta priser automatiskt? | Ja, via API:t. "Appar och skript som hämtar data gör det genom API:t, inte genom att läsa sidorna." |
| Får vi spara priserna? | Ja, för eget bruk. "Dit räknas en app som visar priserna för sina användare, så länge den inte lämnar dem vidare som dataset, spegel eller API." |
| Vad kostar det? | 0 kr för 60 anrop i minuten och 2 000 rader om dagen. En rad är en vara i en butik. Nästa nivå kostar 249 kr i månaden plus moms och är inte aktuell. |
| Räcker det? | Ja, enligt vår räkning. Knappt 170 varor i tre butiker är omkring 500 rader per hämtning. |
| Vilka butiker finns? | De tre butiker som Johan handlar i finns med. ICA och City Gross har hela sortimentet. Lidl har främst erbjudanden. |
| Finns kampanjer? | Ja: ordinarie pris, kampanjpris, medlemspris och flerköp, med giltighetstid. |

## Krav på appen

1. Texten "Prisdata från primat.nu" med länk syns där priserna visas.
2. Priserna ligger i Supabase bakom inloggning, aldrig i repot, i tester eller i byggda filer.
3. Nyckeln ligger bara i Supabase eller GitHub Secrets. Johan skapar den själv på primat.nu, eftersom den hör till en mejladress.
4. Vi läser aldrig sidorna på primat.nu med ett program.
5. Saknas ett pris används det uppskattade (BR-6-C).

## Risker

- **Gratisnivån.** Den gäller "utveckling, test och enklare appar". Nivån för 249 kr beskrivs som den för "appar i drift mot användare". En app för en familj bör räknas som enklare, men Primat har inte bekräftat det. Säger de nej slutar vi, eftersom appen ska vara gratis i drift.
- **Källorna.** Primat samlar in priserna från kedjorna. Villkoren säger inte att kedjorna har gett tillstånd. Det är samma sorts risk som med ReceptAPI.
- **Beroendet.** Tjänsten är under utveckling och kan ändras. De uppskattade priserna gör att appen fungerar utan den.
- **Fel vara.** Varje basvara ska kopplas för hand till en vara i varje butik. Osäkra träffar används inte.

## Andra källor

| Källa | Bedömning |
|---|---|
| ICA direkt | Nej. ICA nekade oss förut, se [ica.md](ica.md). |
| Coop direkt | Nej. Innehållet "får inte lagras, kopieras, mångfaldigas eller på annat sätt utnyttjas utan Coops föregående och skriftliga tillåtelse" ([om webbplatsen](https://www.coop.se/Globala-sidor/Om-webbplatsen/webbplatsen/)). |
| Lidl och City Gross direkt | Inte avgjort. robots.txt för [Lidl](https://www.lidl.se/robots.txt) och [City Gross](https://www.citygross.se/robots.txt) förbjuder inte varusidorna. Vi hittade inga villkor som svarar på frågan. Behövs inte om vi använder Primat. |
| Matpriskollen | Nej. Punkt 4.3 och 11.1 i [villkoren](https://matpriskollen.se/allmanna-villkor-matpriskollen) förbjuder kopiering av data, och robots.txt stänger `/api`. |
| Matmoms | Nej. Enligt [startsidan](https://matmoms.se/) finns bara ICA, Coop och Willys. |
| Matindex | Inte granskad. [robots.txt](https://matindex.se/robots.txt) stänger ute Claudes robot. |
