# Näringsvärden från Livsmedelsverket (livsmedelsverket.se)

Granskad 28 december 2026, för #182. Claude har läst [sidan om API:t och licensen](https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen), [sidan om Livsmedelsdatabasen](https://www.livsmedelsverket.se/livsmedel-och-innehall/naringsamne/livsmedelsdatabasen), [API-beskrivningen](https://dataportal.livsmedelsverket.se/livsmedel/swagger/index.html) och robots.txt. Inga livsmedel hämtades i genomgången.

**Rekommendation: ja, med kraven nedan.** Myndigheten lämnar ut databasen som öppna data, genom ett API som är gjort för program.

**Johans svar:** ja, 28 december 2026.

## Vad sajten säger

- Licensen är [Creative Commons Erkännande 4.0](https://creativecommons.org/licenses/by/4.0/deed.sv) (CC BY 4.0). "Det innebär att du har tillstånd att använda och distribuera våra öppna data samt skapa bearbetningar. Livsmedelsverket ska anges som källa." API-beskrivningen anger samma licens.
- [robots.txt på www.livsmedelsverket.se](https://www.livsmedelsverket.se/robots.txt) förbjuder bara `/sok` och `/en/sok`.
- `dataportal.livsmedelsverket.se`, där API:t ligger, har ingen robots.txt. Den svarade 404.

## Svar på våra frågor

| Fråga | Svar |
|---|---|
| Får appen hämta värdena automatiskt? | Ja, via API:t. |
| Får värdena ligga i det publika repot? | Ja. Licensen tillåter att data sprids och bearbetas om källan anges. |
| Vad kostar det? | Inget, och ingen nyckel behövs. |
| Finns en gräns för antal anrop? | Ingen som vi hittade. Vi håller oss till ett i taget med paus. |
| Vad gäller värdena? | Alltid 100 g ätlig del. |

## Krav på appen

1. Texten "Näringsvärden från Livsmedelsverket" syns där näringen visas, med länk till källan och licensen. Där står också att appen har räknat ut värdena, eftersom licensen kräver att bearbetningar märks.
2. Importen körs för hand, aldrig enligt schema. Den gör en förfrågan åt gången med paus och tydlig User-Agent, och slutar vid första nekande eller fel.
3. Näringsvärden hämtas bara för livsmedel som är kopplade till en vara i appen. Listan med alla livsmedels namn och nummer läses en gång för att kunna koppla för hand, och sparas inte i repot.
4. Repot får livsmedlets nummer, namn, version och de fem värden som appen visar.
5. Tester gör inga anrop.

## Så räknar appen

- Varje vara är kopplad för hand i `packages/domain/src/nutrition-wares.ts`. Där står också vilka varor som saknar en tillräckligt lik motsvarighet. En vara som räknas som ett liknande livsmedel namnges på receptet. Johan godkände det 28 december 2026. Efter en ändring körs `npm run foods`.
- Databasen anger hur stor del av vikten som är avfall, till exempel skal. Den delen räknas bort. Undantagen är filéer och skalade räkor, där siffran gäller hela fisken eller räkan med skal, och rader som säger benfri.
- Fläskkarré räknas bara när raden säger "benfri" eller "med ben". Kotletter räknas med ben när raden inte säger något. Hel kyckling räknas inte, eftersom siffran beror på hur mycket skinn man äter. Högrev räknas inte, eftersom databasen bara har den utan fett.
- Vikten för styck, dl och burk kommer från prislistan. När prislistan saknar en vikt har vi lagt till en egen ungefärlig i `nutrition-wares.ts`.
- Kryddor, fond, kapris och röd currypasta saknas ofta i databasen. De räknas inte med, och receptet säger vilka det gäller. Johan godkände det 28 december 2026.
- Säger raden något som kan ändra varan eller vikten visas ett spann i stället för en siffra. Det gäller till exempel en procentsats, kokt, torkad, "till fritering", ett val med "eller" eller en egen vikt som "4 laxfiléer (ca 600 g)". Orden står i `packages/domain/src/same-ware.ts`.
- Finns varan inte i `nutrition-wares.ts` räknas den som sin sort, som namnet slutar på: "lammfärs" är färs. Sorterna står i `packages/domain/src/rough-nutrition-wares.ts`. Spannet är 25 procent åt varje håll, och bredare för kokt, torkad, mager och det maten friteras i. Receptet säger vilka rader som räknades som en annan vara. Spannet visas hur brett det än är. Kan en rad vara vad som helst visas "minst" för resten, och receptet säger vilken rad som inte är med. Johan bestämde det 29 december 2026.
