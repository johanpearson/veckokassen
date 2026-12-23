# Prompter till Claude Code

Arbetet ligger i [GitHub Issues](https://github.com/johanpearson/veckokassen/issues). En issue per session, en PR per issue. Skills och ordningen mellan dem styrs av `CLAUDE.md`. Blir en session lång: `/handoff`.

## Bygg nästa issue

```
Ta nästa öppna issue med etiketten ready-for-agent som inte är blockerad, lägst nummer först. Läs den, CLAUDE.md och de delar av planen och designen den pekar på. Säg kort hur du tänker lösa den och om du behöver något av mig, och bygg sedan. Öppna en PR som stänger issuen när varje acceptanskriterium är uppfyllt och CI är grön. Skriv i PR:en hur jag provar den på mobilen. Merga inte själv.
```

## Dela upp nästa etapp

Etapp 0 finns redan som issues 1 till 6. Gör nästa etapps issues först när den förra är klar, eftersom det vi lär oss ändrar resten. Klistra in etappens prompt nedan. Claude visar ett förslag som du godkänner innan något skapas.

## Etapp 1: recept från nätet

```
/to-tickets Dela upp etappen i issues med etiketten etapp-1. Läs CLAUDE.md och etapp M1, BR-11, BR-12 och SYN-3 i planen. Bygg inget än.

Ta med det här, i den här ordningen:
1. Granska villkor och robots.txt för Köket, Arla och ICA. Skriv docs/sources/*.md och vänta på mitt ja innan något jobb hämtar sidor.
2. Under tiden: ingredienstolken i packages/domain, testdrivet. Den ska klara svenska mått, bråk, intervall, "efter smak" och parenteser. Mål: minst 95 procent rätt på 200 rader, resten märkta som osäkra. Skriv raderna själv i realistisk form.
3. Utvärdera npm-paketet recipe-scrapers mot egen parser. Rekommendera ett val.
4. Edge function importera-recept och skärmen där osäkra rader rättas.
5. Våra recept: spara, egna recept, flikar.
6. Veckojobbet indexera-recept, en godkänd källa i taget.

Sista issuen: visa mig 50 tolkade recept att stickprova innan etappen räknas som klar.
```

## Etapp 2: planera och handla ihop

```
/to-tickets Dela upp etappen i issues med etiketten etapp-2. Läs CLAUDE.md och etapp M2, BR-1, BR-2, BR-3, BR-5, BR-6-A, BR-6-C, BR-7, BR-8, SYN-3 och SYN-4 i planen. Bygg inget än.

Börja med planeraren som ren funktion med seed. Testa den med 1 000 slumpade val: varje frekvens och uteslutning följs, annars returneras en förklaring. Bygg sedan inköpslistan med hela förpackningar och schablonpriser för cirka 250 basvaror och en faktor per butik. Föreslå schablonpriserna i en fil som jag kan rätta. Avsluta med skärmarna, inbjudan och live-synk, testat med två webbläsare och offline.
```

## Etapp 3: riktiga priser

```
/to-tickets Dela upp etappen i issues med etiketten etapp-3. Läs CLAUDE.md och etapp M3 och BR-6 i planen. Bygg inget än. Räkna med en butik per leverans: ICA, City Gross, Lidl.

För varje butik: granska villkor och robots.txt i docs/sources och vänta på mitt ja. Bygg sedan adaptern mot PriceSource med kontraktstest, tolkning av flerköp som "4 för 50" och matchning mot basvaror. Osäkra träffar används inte. Går en butik inte att hämta tillåtet, bygg snabb manuell inmatning av veckans kampanjer i stället.
```

## Etapp 4: mål och näring

```
/to-tickets Dela upp etappen i issues med etiketten etapp-4. Läs CLAUDE.md och etapp M4, BR-4 och SYN-2 i planen. Bygg inget än.

Importera Livsmedelsverkets livsmedelsdata och visa källan i appen. Räkna näring i kod. Mål finns bara för vuxna: högst 0,75 kg per vecka, och ett lägsta dagligt intag som du föreslår med källa och jag godkänner. Avvisa mål som skulle ge undervikt. Testa mot planens räkneexempel (2 210 kcal). Bara ägaren får läsa vikt och mål, bevisat med databastest.
```
