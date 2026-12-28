# Design

Godkänd 23 december 2026. Bilderna i `screens/` är facit. Exakta mått, texter och tallrikarnas ritkod finns i `source/*.dc.html`. Källfilerna är ett designformat, inte React: läs av värden, kopiera inte strukturen. Recept, priser och `exempel.se` är påhittade.

**Etapp 4**, godkänd 26 december 2026: bild 6 till 12 i `screens/` och den klickbara skissen `source/etapp-4.html`. Den ersätter bild 1 (valen flyttar till Planera och Standardval) och bild 4 (listan). Tills en skärm är ombyggd gäller den gamla bilden.

**Näring**, ändrat 27 december 2026: portioner och kcal per person på bild 3 har utgått. Receptet visar i stället näring per portion under ingredienserna. Förslagen och Våra recept visar kcal per portion på raden under namnet, och källan under listan. Under sökfältet i Våra recept finns filtren Kalorisnålt, Proteinrikt och Fiberrikt, med samma knappar som önskemålen i Planera. Gränsen står under knapparna när ett filter är på. Samma tre finns bland önskemålen i Planera och Standardval, med gränsen och källan under knapparna när något av dem är valt. I Planera står de också under sammanfattningen av valen.

## Känslan

Självsäker, snabb och matglad. Stor typografi, tydliga färgfält, mycket vitt. Maten står för färgen.

## Typsnitt

Familjen Grotesk (OFL), egen kopia via `@fontsource/familjen-grotesk`. Vikter 400, 500, 600, 700.

| Roll | Storlek | Vikt |
|---|---|---|
| Totalpris | 56 px, spärrning -0,04em | 700 |
| Sidrubrik | 34-40 px, radhöjd 1-1,05 | 600 |
| Sektionsrubrik | 18-21 px | 600 |
| Brödtext, rader | 16-18 px | 400-500 |
| Stödtext | minst 13 px | 400-600 |

Siffror som jämförs använder `tabular-nums`.

## Färger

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

## Tallriken

Varje recept visas som en tecknad tallrik sedd uppifrån, aldrig som foto. Det gäller även egna recept.

- Kant (r 49), botten (r 38,5) och enkla former för råvarorna i en 100 x 100 viewBox.
- `source/Plate.dc.html` har tio färdiga tallrikar och hjälpfunktioner för former.
- I appen byggs tallriken av titeln och receptets största råvaror. Samma recept ger alltid samma tallrik.
- Titeln avgör vilken sorts rätt det är. En soppa eller gryta fyller tallriken med såsens färg, en gratäng, paj, pizza, pannkaka eller tortilla ritas som sig själv, och i en bowl eller sallad får varje råvara sin del. Annars ligger huvudråvaran till höger med två tillbehör bredvid.
- Det som står i titeln syns alltid. En okänd råvara ritas bara när det inte finns annat än garnering att rita. Hellre få tydliga former än många.
- Titta på alla på sidan `/tallrikar` när något ändras.
- Den är dekor (`aria-hidden`), eftersom receptets namn alltid står bredvid.

## Layout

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

## Rörelse

Bara när den förklarar något: valt recept landar på veckans rad, summan räknas om, avbockad vara stryks. 150-250 ms. Av vid `prefers-reduced-motion`.

## Texter

Kort och vardagligt, svenska. Knappar säger vad som händer: "Hitta recept", "Lägg i veckan". Fel säger vad som hände och vad man kan göra. Uppskattade priser skrivs med "ca".

## Undvik

Gradienter, glaseffekter, skuggade kort överallt, emojis, ikoner i färgade rutor, lila standardtema, stockfoton, chattbubblor, påhittade citat och slogans. Lägg inte till ett komponentbibliotek med eget utseende.
