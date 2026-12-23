# Receptläsare: `recipe-scrapers` eller egen

Granskad 23 december 2026. Gäller BR-11-A, BR-11-B och BR-9-A. Vi har bara använt påhittade sidor och inte hämtat något från receptsajter.

**Rekommendation: en egen, liten läsare.** Paketet kastar hela receptet när ett fält som vi inte behöver saknas.

**Johans svar:** väntar.

## Samma sidor i båda

`recipe-scrapers` 3.9.0 mot ett utkast på 23 rader som bara läser JSON-LD. Vi läste titel, ingredienser, tid och portioner ur 23 påhittade sidor.

| Sida | Paketet | Egen |
|---|---|---|
| Vanlig JSON-LD, `@graph`, flera block, `@type` som lista | rätt | rätt |
| Trasig JSON | fel | inget recept |
| Trasigt block före ett helt | rätt | rätt |
| Tid saknas | tom tid | tom tid |
| Portioner som text, "Räcker till 4 personer" | "4 servings" | 4 |
| Portioner i ord, "fyra" | "fyra" | tomt |
| Portioner saknas | **hela receptet faller** | tomt |
| Bild, författare, beskrivning och steg saknas | **hela receptet faller** | rätt |
| Ingen receptdata | fel | inget recept |
| Microdata i stället för JSON-LD | faller, men går med reservvärden | **inget recept** |
| Två recept på sidan | det sista | det första |

Paketet kan få reservvärden för portioner, författare, beskrivning och bild. Det finns inget för steg, så ett recept utan steg faller ändå. Vi sparar inte steg från nätet, och #17 kräver att fält som saknas syns som tomma.

## Övrigt

| | Paketet | Egen |
|---|---|---|
| koket.se, ica.se | på listan, läses med den allmänna läsaren | samma JSON-LD-läsning |
| arla.se | egen läsare för gruppnamn och steg | utan gruppnamn |
| Okänd sajt | läses med den allmänna läsaren, samma svar som ovan | samma läsning för alla |
| Licens | MIT, även cheerio och zod | vår |
| Storlek, minifierad | 748 kB | 1,6 kB |
| Beroenden | tre egna, plus cheerio och zod. `npm audit` varnar för css-what, som cheerio drar in | inga |
| Underhåll | två ansvariga, första versionen i februari 2026, 3.9.0 den 21 december. 4.0 är på väg med sju förhandsversioner på två dygn | vi |

Stödet för de tre sajterna väger lätt, eftersom svaret är nej för alla tre som källor. Vi har inte kunnat hämta nedladdningssiffror.

## Node och Supabase Edge Functions

Vi körde båda i Node 22, i Deno 2.9 och i Supabases egen funktionsmiljö lokalt (edge-runtime 1.83.0). Svaren var desamma. I Supabase kördes paketet hopbyggt till en fil, eftersom testmiljön inte kom åt npm därifrån. Inget är publicerat till det riktiga projektet.

**`packages/domain` går inte att använda i en edge function som koden ser ut nu.** Importerna saknar filändelse (`"./ingredient"`), och då startar funktionen inte. Node stannar på samma sak, så schemalagda jobb berörs också. Vi provade en rättning i en kopia:

1. Skriv `.ts` i importerna i `packages`.
2. Sätt `allowImportingTsExtensions` i `tsconfig.base.json`.
3. Peka ut `@veckokassen/domain` i funktionens `deno.json`.

Efter det svarade funktionen med tolkade ingredienser. Typkontrollen, domäntesterna och Node fungerade också. Ändringen hör till #17.

## Risker med en egen läsare

- Sidor med bara microdata ger inget recept. Användaren får skriva in det själv, som #17 redan kräver. Händer det ofta lägger vi till microdata.
- Den är inte provad på riktiga sidor. De första länkarna som Johan klistrar in blir provet.
- Läsaren har ett enda anrop, HTML in och recept ut. Visar den sig för svag går det att byta till paketet bakom samma anrop.
