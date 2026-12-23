# Prompter till Claude Code

Skills och ordningen mellan dem styrs av `CLAUDE.md`. Vill du ha en etapp som issues först: skriv `/to-tickets etapp M1 i docs/plan/plan.json`. Blir en session lång: `/handoff`.

En etapp i taget, helst i en ny session. Gå vidare när du har provat resultatet på mobilen.

## Etapp 0: grund

```
Läs CLAUDE.md, docs/design/DESIGN.md, docs/SETUP.md och etapp M0 i docs/plan/plan.json. Bygg etapp 0.

Leverera i små PR:er:
1. Workspaces, strict TypeScript, lint, Vitest, Playwright, axe och beroenderegler. CI som kör allt. Installera code-ratchet med exakt version (`npm install --save-dev --save-exact code-ratchet`) och kör `npx code-ratchet --format github` som stoppande steg på PR:er. Det kräver `fetch-depth: 0` i checkout. Visa att steget blir rött på en fil med sämre poäng innan du går vidare. Skapa npm-skripten `typecheck` och `test` i roten, eftersom Stop-hooken i `.claude/hooks` använder dem, och visa att hooken stoppar på ett rött test.
2. Designens färger och typsnitt som tokens. Plate-komponenten, deterministisk från en lista råvaror, med tester och skärmbild.
3. Supabase lokalt: migrationer för hushåll och medlemmar, RLS, rättigheter och test med två hushåll.
4. Inloggning med e-postadress och lösenord, utan mejl. Test som visar att ett konto utan hushåll inte ser någon data. Ett litet skript eller SQL-exempel som skapar första hushållet.
5. Deploy till GitHub Pages, installerbar som PWA, versionsnummer synligt i appen.

Börja med en kort plan och säg vad jag behöver göra själv enligt SETUP.md. Fortsätt med det som inte kräver mina konton medan du väntar. Be aldrig om hemligheter i chatten.
```

## Etapp 1: recept från nätet

```
Läs CLAUDE.md och etapp M1, BR-11, BR-12 och SYN-3 i planen. Bygg etapp 1.

Ordning:
1. Granska villkor och robots.txt för Köket, Arla och ICA. Skriv docs/sources/*.md och vänta på mitt ja innan något jobb hämtar sidor.
2. Under tiden: ingredienstolken i packages/domain, testdrivet. Den ska klara svenska mått, bråk, intervall, "efter smak" och parenteser. Mål: minst 95 procent rätt på 200 rader, resten märkta som osäkra. Skriv raderna själv i realistisk form.
3. Utvärdera npm-paketet recipe-scrapers mot egen parser. Rekommendera ett val.
4. Edge function importera-recept och skärmen där osäkra rader rättas.
5. Våra recept: spara, egna recept, flikar.
6. Veckojobbet indexera-recept, en godkänd källa i taget.

Visa mig 50 tolkade recept att stickprova innan etappen räknas som klar.
```

## Etapp 2: planera och handla ihop

```
Läs CLAUDE.md och etapp M2, BR-1, BR-2, BR-3, BR-5, BR-6-A, BR-6-C, BR-7, BR-8, SYN-3 och SYN-4 i planen. Bygg etapp 2.

Börja med planeraren som ren funktion med seed. Testa den med 1 000 slumpade val: varje frekvens och uteslutning följs, annars returneras en förklaring. Bygg sedan inköpslistan med hela förpackningar och schablonpriser för cirka 250 basvaror och en faktor per butik. Föreslå schablonpriserna i en fil som jag kan rätta. Avsluta med skärmarna, inbjudan och live-synk, testat med två webbläsare och offline.
```

## Etapp 3: riktiga priser

```
Läs CLAUDE.md och etapp M3 och BR-6 i planen. Bygg etapp 3, en butik per leverans: ICA, City Gross, Lidl.

För varje butik: granska villkor och robots.txt i docs/sources och vänta på mitt ja. Bygg sedan adaptern mot PriceSource med kontraktstest, tolkning av flerköp som "4 för 50" och matchning mot basvaror. Osäkra träffar används inte. Går en butik inte att hämta tillåtet, bygg snabb manuell inmatning av veckans kampanjer i stället.
```

## Etapp 4: mål och näring

```
Läs CLAUDE.md och etapp M4, BR-4 och SYN-2 i planen. Bygg etapp 4.

Importera Livsmedelsverkets livsmedelsdata och visa källan i appen. Räkna näring i kod. Mål finns bara för vuxna: högst 0,75 kg per vecka, och ett lägsta dagligt intag som du föreslår med källa och jag godkänner. Avvisa mål som skulle ge undervikt. Testa mot planens räkneexempel (2 210 kcal). Bara ägaren får läsa vikt och mål, bevisat med databastest.
```
