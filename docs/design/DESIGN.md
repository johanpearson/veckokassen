# Design

Johan godkände ett nytt utseende 28 december 2026. Sidan `/styleguide` visar grunden och komponenterna, utan konto. Komponenterna byts in i hela appen i #207.

**Alla skärmar har ännu det gamla utseendet.** Bygger du något i dem före #207 gäller [Det gamla utseendet](#det-gamla-utseendet) längre ner. Där står också det som inte ändras: tallriken, texterna och vad varje skärm innehåller. Säger de två delarna olika gäller den här för allt nytt.

## Riktningen

Varmt vitt papper, tallgrönt för det man trycker på och dämpade toner som säger vad något betyder. Ytorna är mjuka och runda. Glas används bara på det som flyter ovanpå innehållet. Maten står fortfarande för färgen.

## Nya färger

En `Tint` är bakgrunden till texten med samma namn. Tokens ligger under `:root:has(.new-design)` i `tokens.css`, så en skärm får det nya utseendet när den ligger i `.new-design`.

| Token | Värde | Används till | Kontrast |
|---|---|---|---|
| `bg` | #F6F5F1 | bakgrund | |
| `milk` | #FEFEFD | kort | |
| `white` | #FFFFFF | text på `pine` | |
| `ink` | #161817 | text | 16,4:1 mot `bg` |
| `muted` | #595E5B | stödtext | 6,1:1 mot `bg` |
| `pine` | #1B3B2B | knappar och aktivt val | 12,3:1 med vit text |
| `control` | #7C827E | ram på fält och kryssrutor | 3,6:1 mot `bg` |
| `sage` | #2F5A41 | besparing | 6,3:1 |
| `sageTint` | #DDE8DC | | |
| `terracotta` | #8A3F24 | extrapris och varning | 6,0:1 |
| `terracottaTint` | #F6E2D8 | | |
| `ochre` | #6B4A0B | uppskattat pris | 6,6:1 |
| `ochreTint` | #F5E8C8 | | |
| `mist` | #2F4C61 | information | 7,3:1 |
| `mistTint` | #DEE8EE | | |

Färg får aldrig vara det enda som skiljer två saker åt. Uppskattade priser skrivs fortfarande med "ca".

## Ny typografi

Familjen Grotesk, som förut.

| Roll | Token | Storlek och radhöjd | Vikt | Spärrning |
|---|---|---|---|---|
| Summa | `--font-total` | 44/44 px | 700 | -0,04em |
| Sidrubrik | `--font-title` | 30/32 px | 600 | -0,025em |
| Sektion | `--font-section` | 19/24 px | 600 | -0,01em |
| Rad | `--font-body` | 16/22 px | 500 | 0 |
| Stödtext | `--font-support` | 13/18 px | 500 | 0 |

Priser och antal använder `tabular-nums`.

## Nya mått

- Avstånd: 4, 8, 12, 16 och 24 px (`--space-xs` till `--space-xl`).
- Rundning: 12 px på fält, 20 px på kort, 28 px på ark. Dockan och chips är helt runda.
- Tryckytor är minst 44 px.
- Sidan håller i 360 px. På bredare skärm: centrerad kolumn, högst 480 px.

## Glas

- Bara dockan, inmatningsfältet, toasten och arken har oskärpa. Högst två suddiga ytor syns samtidigt.
- Kort är mjölkvita (`milk`) utan oskärpa.
- Vitt med `0.88` bakom text. Med `0.72` får `muted` bara 3,6:1 över mörkt innehåll. `glass.test.ts` räknar på varje färg en tallrik kan ha, eftersom axe sällan kan bedöma text på genomskinliga ytor.
- `blur(20px) saturate(140%)`, kanten `1px solid rgb(255 255 255 / 0.85)` och en mjuk skugga. Allt finns som `--glass-*`.

## Ny rörelse

Två fjädrar med CSS `linear()`: `--spring-short` (200 ms) och `--spring-long` (380 ms). De är 0 s vid `prefers-reduced-motion`. Rörelse används bara när den förklarar något.

## Komponenter

De ligger i `apps/web/src/components`. Lägena syns på `/styleguide`.

- Ikonerna kommer från `lucide-react`.
- Allt som går att svepa eller dra går även att göra med knapp.
- `Sheet` dras ner i överkanten, så att innehållet går att skrolla. Ett upptaget ark stängs inte på något sätt.
- `CheckRow` sveps åt höger för att bocka av och åt vänster för Har hemma, från 96 px. Svep börjar inte inom 32 px från skärmkanten, där Android har sin bakåtgest.
- `Toast` försvinner efter 8 sekunder, men inte medan en av dess knappar har fokus eller något sparas.
- `ChipRow` radbryter, så att alla val syns utan att skrolla i sidled.
- `Carousel` går ut till sidans kant, så att korten inte klipps vid marginalen. Den ligger direkt på sidan eller i ett ark, inte i ett kort, eftersom den räknar med marginalen `--page-margin`.
- Ett ord delas bara när det är bredare än hela raden. Behöver det mer plats får ett `BentoCard` hela bredden, och priset i `CheckRow` hamnar under namnet. Använd inte `hyphens: auto`, eftersom vissa mobiler inte kan avstava svenska.
- Korten i `Carousel` har alltid något att trycka på, så att raden går att nå med tangentbord.

## Undvik i det nya

Gradienter, glas på kort eller i flera lager, emojis, ikoner i färgade rutor, stockfoton, chattbubblor, påhittade citat och slogans. Lägg inte till ett komponentbibliotek med eget utseende.

## Det gamla utseendet

Gäller varje skärm i appen till #207.

Godkänd 23 december 2026. Bilderna i `screens/` är facit. Exakta mått, texter och tallrikarnas ritkod finns i `source/*.dc.html`. Källfilerna är ett designformat, inte React: läs av värden, kopiera inte strukturen. Recept, priser och `exempel.se` är påhittade.

**Etapp 4**, godkänd 26 december 2026: bild 6 till 12 i `screens/` och den klickbara skissen `source/etapp-4.html`. Den ersätter bild 1 (valen flyttar till Planera och Standardval) och bild 4 (listan). Tills en skärm är ombyggd gäller den gamla bilden.

**Näring**, ändrat 27 december 2026: portioner och kcal per person på bild 3 har utgått. Receptet visar i stället näring per portion under ingredienserna. Förslagen och Våra recept visar kcal per portion på raden under namnet, och källan under listan. Under sökfältet i Våra recept finns filtren Kalorisnålt, Proteinrikt och Fiberrikt, med samma knappar som önskemålen i Planera. Gränsen står under knapparna när ett filter är på. Samma tre finns bland önskemålen i Planera och Standardval, med gränsen och källan under knapparna när något av dem är valt. I Planera står de också under sammanfattningen av valen.

### Känslan

Självsäker, snabb och matglad. Stor typografi, tydliga färgfält, mycket vitt. Maten står för färgen.

### Typsnitt

Familjen Grotesk (OFL), egen kopia via `@fontsource/familjen-grotesk`. Vikter 400, 500, 600, 700.

| Roll | Storlek | Vikt |
|---|---|---|
| Totalpris | 56 px, spärrning -0,04em | 700 |
| Sidrubrik | 34-40 px, radhöjd 1-1,05 | 600 |
| Sektionsrubrik | 18-21 px | 600 |
| Brödtext, rader | 16-18 px | 400-500 |
| Stödtext | minst 13 px | 400-600 |

Siffror som jämförs använder `tabular-nums`.

### Färger

| Token | Värde | Används till |
|---|---|---|
| `bg` | #FFFFFF | bakgrund |
| `ink` | #1A1719 | text, valt läge i reglage, summeringsfältet |
| `muted` | #665D62 | stödtext |
| `line` | #E8E3E5 | avdelare |
| `field` | #F3EFF1 | bakgrund i reglage |
| `control` | #8B8186 | ram på fält och kryssrutor |
| `beet` | #8A1446 | knappar, länkar, valda recept |
| `deal` | #FFD91A | extrapris och inköpslistans prisfält |
| `plateBlue` | #24406B | toppen på Våra recept |
| `salmon` | #F47F5E | exempel på receptsidans fält |

Gult betyder pris. Använd det inte som allmän dekoration. Undantagen är knappen Hämta på den blå ytan och linjen i kamerabilden på Skanna. Mörkt läge ingår inte i första versionen.

### Tallriken

Varje recept visas som en tecknad tallrik sedd uppifrån, aldrig som foto. Det gäller även egna recept.

- Kant (r 49), botten (r 38,5) och enkla former för råvarorna i en 100 x 100 viewBox.
- `source/Plate.dc.html` har tio färdiga tallrikar och hjälpfunktioner för former.
- I appen byggs tallriken av titeln och receptets största råvaror. Samma recept ger alltid samma tallrik.
- Titeln avgör vilken sorts rätt det är. En soppa eller gryta fyller tallriken med såsens färg, en gratäng, paj, pizza, pannkaka eller tortilla ritas som sig själv, och i en bowl eller sallad får varje råvara sin del. Annars ligger huvudråvaran till höger med två tillbehör bredvid.
- Det som står i titeln syns alltid. En okänd råvara ritas bara när det inte finns annat än garnering att rita. Hellre få tydliga former än många.
- Titta på alla på sidan `/tallrikar` när något ändras.
- Den är dekor (`aria-hidden`), eftersom receptets namn alltid står bredvid.

### Layout

- Utgå från 390 px. Ska fungera från 360 px. På bredare skärm: centrerad kolumn, max 480 px.
- Sidmarginal 20 px. Rader delas av tunna linjer, inte av kort i kort.
- Rundning: 10 px på fält, helt rund på knappar, 3 px på prislappar.
- Tryckytor minst 44 px. Huvudknapp 54-56 px, längst ner.
- Respektera `safe-area-inset`.

Från etapp 4:

- Fast flikrad längst ner: Hem, Recept, Lista, Hushåll. Vald flik är `beet` med fylld ikon.
- Hem har dagens tallrik stor och delvis utanför fältet. Texten ligger under tallriken, aldrig ovanpå, eftersom vissa tallrikar är ljusa.
- Val för en rad och jämförelser öppnas i ett ark nerifrån. Det går att stänga med knapp, Escape och tryck utanför.
- Bekräftelser visas ovanför flikraden, med Ångra när något har tagits bort.

### Rörelse

Bara när den förklarar något: valt recept landar på veckans rad, summan räknas om, avbockad vara stryks. 150-250 ms. Av vid `prefers-reduced-motion`.

### Texter

Kort och vardagligt, svenska. Knappar säger vad som händer: "Hitta recept", "Lägg i veckan". Fel säger vad som hände och vad man kan göra. Uppskattade priser skrivs med "ca".

### Undvik

Gradienter, glaseffekter, skuggade kort överallt, emojis, ikoner i färgade rutor, lila standardtema, stockfoton, chattbubblor, påhittade citat och slogans. Lägg inte till ett komponentbibliotek med eget utseende.
