# Veckokassen

Matplanerare för en familj: gör veckans val, välj bland 10-15 recept från nätet eller egna, få en delad inköpslista med uppskattat pris i den billigaste butiken. Webbapp (PWA) för mobil. Allt ska vara gratis i drift. Repot är publikt.

## Läs innan du bygger

- `docs/plan/requirements.json`: kraven (BR-*) med acceptanskriterier. Sanningen om vad som ska byggas.
- `docs/plan/plan.json`: skärmar, gränssnitt, flöden, datamodell, beslut, risker, etapper. Läs den del som din issue gäller. Tre extra krav (SYN-*) ligger också här.
- `docs/design/DESIGN.md` och `docs/design/screens/`: utseendet. Vid konflikt vinner designen över planens prototyp om utseende, och planen om funktion.
- GitHub Issues: det som ska byggas nu, en PR per issue. Se `docs/agents/issue-tracker.md`.

`docs/plan/plan.html` är samma plan för människor. Läs inte den, den är stor.

## Stack

TypeScript (strict), React, Vite, PWA, npm workspaces. Vitest, Playwright, axe, code-ratchet. Supabase (Postgres, Auth, Realtime, Edge Functions). GitHub Actions och GitHub Pages.

```
apps/web                  skärmar, offline-kö, Supabase-klient
packages/domain           planerare, näring, pris, inköpslista, ingredienstolk
packages/recipe-sources   läser schema.org/Recipe, en liten fil per sajt
packages/price-sources    läser priser från Primat, en butik i taget
packages/nutrition-source hämtar näringsvärden från Livsmedelsverket, körs för hand
packages/job-report       säger i klartext vad ett jobb i GitHub gjorde (BR-24)
supabase/                 migrationer, RLS, databastester, edge functions
.github/workflows/        ci, deploy, indexera-recept, hamta-priser
```

## Regler

1. **TDD.** Skriv ett fallerande test, få det grönt, städa. Testnamn anger kravet, till exempel `BR-2-D förklarar vad som begränsar`.
2. **`packages/domain` är ren.** Inga importer av React, Supabase, nätverk eller klocka. Tid och slump skickas in. CI ska stoppa brott mot detta.
3. **En trasig källa stoppar aldrig resten.** Varje recept- och butiksadapter körs för sig och kan stängas av för sig.
4. **Inga nätanrop i tester.** Använd små sparade exempel. Lägg inte hela sidor, foton eller brödtext från receptsajter i det publika repot. Gör påhittade exempel med samma struktur.
5. **Gissa aldrig en ingrediens.** Osäker tolkning märks och receptet föreslås inte förrän raden är löst. För allergier räknas osäkert som att ingrediensen finns.
6. **Inga nya betaltjänster eller AI-anrop i drift.**
7. **Små PR:er**, en sak i taget. CI ska vara grön före merge.
8. **Kodkvalitet mäts med `code-ratchet`.** Kör `npx code-ratchet` före varje PR. Ingen fil får sänka sin poäng jämfört med `main`, och nya filer ska få 10. Åtgärda fyndet i koden. Stäng inte av regler, sänk inte `threshold` och lägg inte till `exclude` eller `code-ratchet-ignore` utan Johans ja.
9. Kod och identifierare på engelska. Texter i appen på svenska, samlade i en fil per skärm.

## Skills

De ligger i `.claude/skills`. Källor och ändringar: `.claude/skills/SOURCES.md`.

**Alltid:** ponytail på nivå full gäller all kod.

| När | Skill |
|---|---|
| Ett beteende ändras | `tdd` |
| Du läser eller skriver TypeScript | `typescript-best-practices` |
| Något är trasigt, flakigt eller långsamt | `diagnosing-bugs` |
| Du bygger UI | `frontend-design` |
| Ny modul, nytt gränssnitt mellan paket eller ny tabell, innan du kodar | `architect` |
| Exporterad typ, migration, RLS eller fler än tre filer ändrade, före PR | `blast-radius` |
| Före varje PR | `spec-review`, sedan `verification-before-completion`, sedan `pr` |
| Text i docs, PR, issues eller appen | `unslop` |

Johan startar själv `/grill-me`, `/to-spec`, `/to-tickets` och `/handoff`. Föreslå dem när de passar.

**Vid krock, i den här ordningen:**

1. Säkerhetsreglerna nedan och reglerna för hämtning från andra sajter.
2. `docs/plan` för funktion och `docs/design` för utseende.
3. code-ratchet. Det släpper aldrig igenom en sämre fil.
4. `tdd` avgör testerna: varje ändrat beteende börjar med ett rött test, även när ponytail säger att ett litet test räcker.
5. `ponytail` avgör hur mycket kod: den minsta ändring som gör testet grönt. Den får inte ta bort modulgränserna i Stack.

En Stop-hook kör typecheck, test och code-ratchet och låter dig inte avsluta på rött. Kringgå den inte.

## Var testerna körs

Kör inte alla webbtester lokalt. Det tar flera minuter och CI gör det ändå.

| Var | Vad |
|---|---|
| Lokalt, före PR | `npm run lint`, `npm run typecheck`, `npm test`, `npx code-ratchet` och de webbtester som ändringen berör: `npm run test:e2e -- e2e/<fil>.spec.ts`. `npm run test:webkit` om testet är märkt `@webkit`. `npm run test:db` bara om `supabase/` är ändrat |
| CI, på PR:en | Allt, med webbtesterna delade på flera jobb. De viktigaste körs också i WebKit, motorn på iPhone: märk testet med `{ tag: "@webkit" }`. |
| Efter merge | Bygge och publicering. Testerna körs bara om samma filer inte redan har en grön `check` |

Använd inte `retries` för ett ostadigt test. Skriv en issue med hur ofta det faller.

## Säkerhet, extra viktigt eftersom repot är publikt

- Hemligheter ligger bara i GitHub Secrets och Supabase. Aldrig i kod, loggar, tester eller commits. Be aldrig Johan klistra in en hemlighet i chatten.
- Webbappen får bara den publika nyckeln. Nyckeln med full åtkomst används bara i schemalagda jobb, i `radera-konto` och i `meddela-listan` (bara till två databasfunktioner, se `Q-meddela` i planen), och aldrig i workflows som körs på PR från forkar.
- RLS på varje tabell i samma migration som skapar den, plus ett test med två hushåll där det ena får noll rader från det andra. Sätt även uttryckliga rättigheter (GRANT) per tabell och kontrollera Supabase aktuella krav för nya projekt.
- Vem som helst kan skapa ett konto, så ett konto utan hushåll får inte läsa eller skriva något. Första hushållet skapas av Johan enligt `docs/SETUP.md`. Nya hushåll skapas bara med en inbjudan från den som driver appen, och resten av familjen kommer in via hushållets egen inbjudan. Vem som driver appen sätts på konto-id i `private.app_runners`.
- Hämtade priser och recept läses bara av medlemmar i ett hushåll. Skriv dem aldrig till repot eller till publika byggartefakter.
- `importera-recept` tar bara https, kräver medlemskap i ett hushåll, blockerar privata och interna adresser även efter omdirigering, och har gräns för storlek och tid.

## Hämtning från andra sajter

- Slå inte på ett jobb mot en ny sajt innan Johan har godkänt din genomgång av sajtens villkor och robots.txt. Skriv genomgången i `docs/sources/<sajt>.md` med länk och datum.
- Läs sitemap, aldrig söksidor. Högst en förfrågan åt gången med paus, bara nya eller ändrade sidor, tydlig User-Agent. Får vi nej eller blockering: stäng av källan, gå inte runt den.
- Spara titel, ingredienser, tid, portioner och länk. Inte foton. Steg sparas bara för egna recept.
- npm-paketet `recipe-scrapers` (MIT) stöder koket.se, arla.se och ica.se. Utvärdera det innan du skriver egen parser.

## Kända fallgropar

- Supabase gratisprojekt pausas vid för lite aktivitet under en vecka. Jobben ger viss aktivitet men ingen garanti. Listan ska gå att läsa offline.
- Appen skickar inga mejl. Inloggning är e-postadress och lösenord, med bekräftelsemejl avstängt i Supabase. Adressen är därmed overifierad: ge aldrig åtkomst utifrån e-postadress.
- En inbjudningslänk kan öppnas i webbläsaren i stället för i den installerade appen. Visa därför även en kod som går att skriva in.
- GitHub kan stänga av schemalagda workflows i publika repon som är inaktiva länge. Visa i appen när recept och priser senast hämtades.
- GitHub Pages ligger under `/<repo>/`. Sätt Vites `base` och testa omladdning på undersidor.

## Klart betyder

Acceptanskriterierna i issuen har test, CI är grön inklusive code-ratchet, skärmarna är jämförda mot `docs/design/screens` i 390 px bredd, inga axe-fel, och Johan har fått en länk att prova på mobilen.
