# Receptläsare: `recipe-scrapers` eller egen

Granskad 23 december 2026. Gäller BR-11-A, BR-11-B och BR-9-A. Vi har bara använt påhittade sidor och inte hämtat något från receptsajter.

**Rekommendation: en egen, liten läsare.** De två läser nästan lika bra. Paketet har kända säkerhetshål utan rättning och är stort för det lilla vi behöver.

**Johans svar:** ja till en egen läsare, 23 december 2026. Den byggs i #17, och vi installerar inte paketet.

## Så ligger recept på en sida

De flesta receptsidor har en dold ruta med receptet i ett format för sökmotorer, JSON-LD. En del sidor märker i stället upp den synliga texten, så kallad microdata. Paketet läser båda. Det egna utkastet läser bara JSON-LD.

## Samma sidor i båda

Vi jämförde version 3.9.0 med ett utkast på 32 rader. Båda läste titel, ingredienser, tid och portioner ur 23 påhittade sidor. Tabellen visar de som säger något om valet.

| Sida | Paketet | Egen |
|---|---|---|
| Vanlig JSON-LD, `@graph` eller flera block | rätt | rätt |
| Trasig JSON | inget recept | inget recept |
| Trasigt block före ett helt | rätt | rätt |
| Tid eller portioner saknas | fältet är tomt | fältet är tomt |
| "Räcker till 4 personer" | texten "4 servings" | talet 4 |
| "fyra" portioner | texten "fyra" | tomt |
| Ingen receptdata | inget recept | inget recept |
| Bara microdata | rätt | **inget recept** |
| Två recept på samma sida | det sista | det första |

Så läser paketet när man hämtar ett fält i taget. Det enklare anropet, `scrapeRecipe`, ger inget recept alls om till exempel portioner, författare eller steg saknas.

## Elakt byggda sidor

Vem som helst kan lägga upp en sida som är gjord för att låsa läsaren. Vi provade sidor på 2 MB.

- **Paketet** hängde i över 40 sekunder på en sida med mycket djup struktur. `npm audit` visar tio varningar, nio av dem allvarliga, i [cheerio](https://www.npmjs.com/package/cheerio) och det som cheerio använder. Ett exempel är [domutils](https://github.com/advisories/GHSA-qx47-vpjg-465w). `npm audit fix` löser inte alla.
- **Egen** hängde också i första utkastet. Efter en rättning tog sex sådana sidor högst 0,1 sekunder var. De sidorna blir test i #17.

#17 har redan gränser för storlek och tid. De minskar risken för båda.

## Övrigt

| | Paketet | Egen |
|---|---|---|
| koket.se och ica.se | stöds med den allmänna läsaren | läser samma JSON-LD |
| arla.se | stöds, även rubriker mellan ingredienser | läser samma JSON-LD, utan rubriker |
| Okänd sajt | läses med den allmänna läsaren | alla sajter läses lika |
| Licens | [MIT](https://www.npmjs.com/package/recipe-scrapers), även cheerio och zod | vår |
| Storlek | 730 kB | 2 kB |
| Beroenden | tre egna, plus cheerio och zod | inga |
| Underhåll | två ansvariga, första versionen i februari 2026. Version 4 är på väg, med sju förhandsversioner den 21 och 22 december | vi |

Stödet för de tre sajterna avgör inte, eftersom svaret är nej för alla tre som källor. Nedladdningssiffror har vi inte kunnat hämta.

## Node och Supabase Edge Functions

Båda är körda i Node 22 och lokalt i Supabases egen funktionsmiljö (edge-runtime 1.83.0), med samma svar på alla 23 sidor. Paketet kördes där ihopbyggt till en fil. Inget är publicerat till det riktiga projektet.

En edge function kan använda koden i `packages`, men inte som den ser ut nu. Importerna saknar filändelse, `"./ingredient"` i stället för `"./ingredient.ts"`, och då startar funktionen inte. Vi rättade det i en kopia, och då tolkade funktionen en ingrediensrad rätt. Schemalagda jobb i Node behöver samma ändring. Den görs i #17: `.ts` i importerna, `allowImportingTsExtensions` i `tsconfig.base.json` och `@veckokassen/domain` i funktionens `deno.json`.

## Risker med en egen läsare

- Sidor med bara microdata ger inget recept, och vi vet inte hur vanliga de är på svenska sajter. Då får man skriva in receptet själv, som #17 redan kräver. Händer det ofta bygger vi ut läsaren.
- Den är inte provad på riktiga sidor. De första länkarna som Johan klistrar in blir provet.
- Läsaren blir en funktion som tar en sida och ger ett recept. Vill vi byta till paketet senare ändras bara den.
