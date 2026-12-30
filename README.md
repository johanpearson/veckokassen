<p align="center">
  <img src="docs/images/veckokassen.png" alt="Tre skärmar ur Veckokassen: receptförslag för veckan, dagens middag och en inköpslista med priser" width="100%">
</p>

<p align="center">
  En matplanerare för hela familjen. Gör veckans val, välj bland receptförslagen och få en delad inköpslista med uppskattat pris.
</p>

<p align="center">
  <a href="https://github.com/johanpearson/veckokassen/actions/workflows/deploy.yml"><img src="https://github.com/johanpearson/veckokassen/actions/workflows/deploy.yml/badge.svg?branch=main" alt="Status för senaste publiceringen"></a>
</p>

<p align="center">
  <a href="#det-här-gör-appen">Funktioner</a> ·
  <a href="#så-är-den-byggd">Teknik</a> ·
  <a href="#datakällor">Datakällor</a> ·
  <a href="#kom-igång-lokalt">Kom igång</a> ·
  <a href="#dokumentation">Dokumentation</a>
</p>

## Det här gör appen

| | |
|---|---|
| **Planera veckan** | Ange antal personer, middagar och matlådor, hur ofta ni vill äta till exempel fisk eller vego, och en budget om ni vill. Appen föreslår recept för hela veckan. |
| **Samla recept** | Klistra in en länk, skriv ett eget recept eller välj bland förslagen. Allergier och sådant ni ogillar sorteras bort. |
| **Handla ihop** | Recepten blir en gemensam lista som uppdateras direkt hos alla i hushållet. Den går att läsa och bocka av utan nät. På mobiler som stöder det går det också att bocka av genom att skanna streckkoden. |
| **Se vad det kostar** | Listan har uppskattade priser, märkta med "ca". Hushåll som har fått butikernas priser påslagna ser priset i sina egna butiker, med kampanjer. |
| **Bevaka varor** | Välj varor att bevaka och slå på notiser, så säger appen till när de är nedsatta. |
| **Följ upp** | Se vad maten kostar per vecka och vad ni äter mest. |

Veckokassen är en webbapp som går att lägga till på mobilens hemskärm. Den är ett privat projekt, och nya hushåll behöver en inbjudan.

> [!IMPORTANT]
> Appen tolkar ingredienser automatiskt och kan ha fel. Läs alltid förpackningen om någon är allergisk.

Bilden överst visar påhittade recept och priser. Fler skärmar finns i [docs/design/screens](docs/design/screens).

## Så är den byggd

```mermaid
flowchart LR
  app["Webbapp<br/>React, GitHub Pages"]
  subgraph supabase["Supabase"]
    db[("Postgres<br/>med RLS")]
    fn["Edge Functions"]
  end
  jobs["Schemalagda jobb<br/>GitHub Actions"]
  sources["ReceptAPI, Primat<br/>och länkade recept"]

  app <-->|"inloggning, data, realtid"| db
  app --> fn
  jobs --> fn
  fn <--> db
  fn --> sources
```

- **Webbapp:** TypeScript, React och Vite.
- **Server:** Supabase med Postgres, Auth, Realtime och Edge Functions. Varje hushåll ser bara sin egen data, och det testas i databasen.
- **Tester:** Vitest, Playwright, axe och databastester. Kodkvaliteten mäts med code-ratchet i varje PR.

### Gratis i drift

Appen har ingen egen server och inga AI-anrop. Den ryms i gratisnivåerna hos tjänsterna, och det sätter några gränser:

- ReceptAPI ger 100 anrop per dag och Primat 2 000 prisrader per dag. Alla hushåll delar på dem.
- Supabase kan pausa ett gratisprojekt som används för lite under en vecka.
- Svarar en källa inte fungerar resten av appen ändå, med uppskattade priser och recept som redan finns.

### Paketen


```
apps/web                   skärmar, offline-kö och Supabase-klient
packages/domain            planering, näring, pris, inköpslista och tolkning av ingredienser
packages/recipe-sources    läser recept från länkar och ReceptAPI
packages/price-sources     läser priser från Primat
packages/nutrition-source  hämtar näringsvärden från Livsmedelsverket
supabase                   migrationer, databastester och Edge Functions
```

`packages/domain` har inga beroenden till React, Supabase, nätverk eller klocka, så reglerna går att testa för sig.

## Datakällor

| Källa | Används till |
|---|---|
| [ReceptAPI](https://receptapi.se) | Receptförslag |
| [Primat](https://primat.nu) | Butikernas priser och kampanjer |
| [Livsmedelsverket](https://www.livsmedelsverket.se) | Näringsvärden, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.sv). Appen räknar om dem per portion. |

Villkoren för källorna i tabellen är genomgångna i [docs/sources](docs/sources). Hämtade recept och priser kan bara läsas av medlemmar i ett hushåll och ligger aldrig i repot.

## Kom igång lokalt

Du behöver Node 24 och Docker, som kör en lokal Supabase.

```bash
npm ci
npm run db:start
npx supabase status
```

Lägg värdena som `supabase status` visar i `apps/web/.env.local`:

```ini
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_KEY=<Publishable key>
```

Starta sedan appen med `npm run dev` och skapa ett konto. Appen visar ditt konto-id. Byt `KONTO-ID` mot det och kör raden, så får kontot ett hushåll:

```bash
sed "s/DITT-KONTO-ID/KONTO-ID/" supabase/scripts/create-household.sql | npx supabase db query -f /dev/stdin
```

Välj sedan Försök igen i appen.

| Kommando | Gör |
|---|---|
| `npm run lint` | Kontrollerar kodreglerna |
| `npm run typecheck` | Kontrollerar typerna |
| `npm test` | Kör enhetstesterna |
| `npm run test:db` | Kör databastesterna |
| `npm run test:e2e` | Kör webbtesterna. Första gången behövs `npx playwright install chromium` |
| `npm run test:webkit` | Kör ett urval av dem i WebKit, motorn i iPhones webbläsare. Första gången behövs `npx playwright install --with-deps webkit` |
| `npx code-ratchet` | Mäter kodkvaliteten |

## Dokumentation

- [Konton, nycklar och drift](docs/SETUP.md)
- [Krav](docs/plan/requirements.json) och [plan](docs/plan/plan.json). Planen finns även som sida att klicka i: ladda ner och öppna `docs/plan/plan.html`.
- [Design](docs/design/DESIGN.md)
- [Så byggs appen med Claude Code](docs/PROMPTS.md)

## Licens

Repot är publikt men har ingen öppen licens. Koden får läsas, men fråga innan du använder den i något eget.
