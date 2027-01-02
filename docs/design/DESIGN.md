# Design

Johan godkände utseendet 28 december 2026. Sidan `/styleguide` visar färgerna, typografin och komponenterna, utan konto. Bilderna i `screens/` visar huvudskärmarna i 390 px bredd.

## Riktningen

Varmt vitt papper, tallgrönt för det man trycker på och dämpade toner som säger vad något betyder. Ytorna är mjuka och runda. Glas används bara på det som flyter ovanpå innehållet. Maten står fortfarande för färgen.

## Färger

En `Tint` är bakgrunden till texten med samma namn. Värdena finns bara i `tokens.css`. Rader delas av `--line`, som är `ink` med 12 %, och med 10 % i mörkt läge.

| Token | Ljust | Mörkt | Används till | Kontrast i ljust läge |
|---|---|---|---|---|
| `bg` | #F6F5F1 | #121A16 | bakgrund | |
| `milk` | #FEFEFD | #1D2823 | kort | |
| `white` | #FFFFFF | #0F1F16 | text på `pine` | |
| `ink` | #161817 | #F2F0E9 | text | 16,4:1 mot `bg` |
| `muted` | #595E5B | #A8B4AC | stödtext | 6,1:1 mot `bg` |
| `pine` | #1B3B2B | #A8D1B5 | knappar och aktivt val | 12,3:1 med vit text |
| `control` | #7C827E | #7D8B83 | ram på fält och kryssrutor | 3,6:1 mot `bg` |
| `sage` | #2F5A41 | #B2DDBE | besparing | 6,3:1 |
| `sageTint` | #DDE8DC | #264533 | | |
| `terracotta` | #8A3F24 | #F6B699 | extrapris och varning | 6,0:1 |
| `terracottaTint` | #F6E2D8 | #50291A | | |
| `ochre` | #6B4A0B | #F0CF82 | uppskattat pris | 6,6:1 |
| `ochreTint` | #F5E8C8 | #443510 | | |
| `mist` | #2F4C61 | #B3D3E6 | information | 7,3:1 |
| `mistTint` | #DEE8EE | #223A4B | | |

I mörkt läge är bakgrunden mörk tallgrön och `pine` ljust salviagrönt med mörk text. Kort är ljusare än bakgrunden, och ark och dockan är ljusare än korten. Tallrikarna och kameran har samma färger i båda lägena. `glass.test.ts` räknar på att text har minst 4,5:1 och att ramar och reglage har minst 3:1 i båda.

Läget väljs under Utseende i Min profil: Följ mobilen, Ljust eller Mörkt. Det gäller mobilen, inte kontot. Startbilden är alltid ljus, eftersom den inte kan följa valet.

Färg får aldrig vara det enda som skiljer två saker åt. Uppskattade priser skrivs fortfarande med "ca".

## Typografi

Familjen Grotesk (OFL), egen kopia via `@fontsource/familjen-grotesk`.

| Roll | Token | Storlek och radhöjd | Vikt | Spärrning |
|---|---|---|---|---|
| Summa | `--font-total` | 44/44 px | 700 | -0,04em |
| Sidrubrik | `--font-title` | 30/32 px | 600 | -0,025em |
| Sektion | `--font-section` | 19/24 px | 600 | -0,01em |
| Rad | `--font-body` | 16/22 px | 500 | 0 |
| Knapp och etikett | `--font-label` | 16/22 px | 600 | 0 |
| Stödtext | `--font-support` | 13/18 px | 500 | 0 |

Priser och antal använder `tabular-nums`.

## Mått

- Avstånd: 4, 8, 12, 16 och 24 px (`--space-xs` till `--space-xl`).
- Rundning: 12 px på fält, 20 px på kort, 28 px på ark. Dockan och chips är helt runda.
- Tryckytor är minst 44 px.
- Sidan håller i 360 px. På bredare skärm: centrerad kolumn, högst 480 px.

## Glas

- Bara dockan, inmatningsfältet, toasten och arken har oskärpa. Högst två suddiga ytor syns samtidigt.
- Kort är mjölkvita (`milk`) utan oskärpa.
- Vitt med `0.88` bakom text. Med `0.72` får `muted` bara 3,6:1 över mörkt innehåll. `glass.test.ts` räknar på varje färg en tallrik kan ha, eftersom axe sällan kan bedöma text på genomskinliga ytor.
- `blur(20px) saturate(140%)`, kanten `1px solid rgb(255 255 255 / 0.85)` och en mjuk skugga. I mörkt läge är glaset `rgb(38 51 44 / 0.92)` med kanten `rgb(255 255 255 / 0.09)` och skuggan `0 10px 30px rgb(0 0 0 / 0.45)`, och det bakom ett ark täcks av `rgb(5 9 7 / 0.62)`. Det som flyter utan oskärpa har samma färg, men helt tät. Det är tätare, eftersom `muted` med `0.88` bara får 4,2:1 över vit mat. Allt finns som `--glass-*`.

## Rörelse

Två fjädrar med CSS `linear()`: `--spring-short` (200 ms) och `--spring-long` (380 ms). De är 0 s vid `prefers-reduced-motion`. Rörelse används bara när den förklarar något.

## Komponenter

De ligger i `apps/web/src/components`. Lägena syns på `/styleguide`.

- Ikonerna kommer från `lucide-react`. Bara tallrikarna, och pilen på det som är hopfällt, är egna.
- `CheckBox` är kryssrutan i `CheckRow` och i Våra butiker.
- Knappar med ram eller fyllning är helt runda. Kort som går att trycka på har kortets rundning.
- Allt som går att svepa eller dra går även att göra med knapp.
- `Sheet` används för alla ark, menyer och frågor. Det dras ner i överkanten, så att innehållet går att skrolla. Ett upptaget ark stängs inte på något sätt.
- `Dock` har flikarna Hem, Recept, Lista och Hushåll och ligger på varje skärm i ett hushåll. Den döljs när ett textfält har fokus och kommer tillbaka när tangentbordet stängs. Den har kvar sin plats, så att inget flyttar sig under fingret.
- `CheckRow` är 44 px hög med en rad text. Kryssrutan och menyn står i linje med namnets första rad. Får mängden och priset inte plats efter namnet hamnar båda på raden under. Priset slutar alltid på samma ställe till höger, och mängden bryts bara när den är bredare än hela raden. Det som räknas i hela, som styck, förpackningar och klyftor, avrundas uppåt. Det ni själva har skrivit och mängder i g, kg, ml, dl och l avrundas inte. Mängder i tsk, msk och krm står i den lilla texten, "Receptet behöver 1,5 tsk", när förpackningen inte är känd och ni inte har skrivit varan själva. De avrundas uppåt till närmaste halva. Märket för extrapris eller ert pris står först i den lilla texten under. Den sveps åt höger för att bocka av och åt vänster för Har hemma, från 96 px. Svep börjar inte inom 32 px från skärmkanten, där Android har sin bakåtgest.
- `Toast` försvinner efter 8 sekunder, men inte medan en av dess knappar har fokus eller något sparas. Ångra för en rensad vecka ligger kvar tills någon stänger den. Toasten ligger ovanför allt annat längst ner och tar ingen egen höjd.
- `ChipRow` radbryter, så att alla val syns utan att skrolla i sidled.
- `Carousel` går ut till sidans kant, så att korten inte klipps vid marginalen. Den ligger direkt på sidan eller i ett ark, inte i ett kort, eftersom den räknar med marginalen `--page-margin`.
- Ett ord delas bara när det är bredare än hela raden. Behöver det mer plats får ett `BentoCard` hela bredden, och mängden och priset i `CheckRow` hamnar under namnet. Använd inte `hyphens: auto`, eftersom vissa mobiler inte kan avstava svenska.
- Korten i `Carousel` har alltid något att trycka på, så att raden går att nå med tangentbord.

## Skärmarna

Recept, priser och `exempel.se` på bilderna är påhittade.

- Utgå från 390 px. Rader delas av tunna linjer, inte av kort i kort. Respektera `safe-area-inset`.
- Text ligger under en tallrik, aldrig ovanpå, eftersom vissa tallrikar är ljusa.
- Val för en rad och jämförelser öppnas i ett ark. Bekräftelser visas som toast, med Ångra när något har tagits bort.

**Lista**: varorna ligger i mjölkvita kort, ett för varje avdelning, med en `CheckRow` för varje vara. Överst hoppar chips till avdelningarna som har varor kvar. De visas från två avdelningar, i stödtextens storlek och med kortare namn än rubrikerna. Det är 8 px mellan texten och kanten och 6 px mellan chipen, så att alla fem får plats på en rad i 360 px. Med större text i mobilen bryts raden. En avbockad vara står kvar tills bocken har fjädrat klart och flyttas sedan till I korgen. Den gruppen är hopfälld tills någon öppnar den. Därför har toasten Ångra även efter en avbockning.

**Brukar finnas hemma**: ovanför avdelningarna på Mat ligger ett mjölkvitt kort när det finns något att fråga om, till exempel "3 varor brukar ni ha hemma: ris, salt och svartpeppar". Under texten ligger knapparna Inte nu och Har hemma till höger. Har hemma flyttar alla varorna till gruppen Har hemma, och toasten har Ångra. Efter ett svar visas kortet inte igen för de varorna den veckan på den mobilen.

**Listans flikar**: listornas namn är text, med en linje i `pine` under den valda. Raden skrollar i sidled när listorna är många, och plusknappen för en ny lista ligger kvar.

**Listans summa och fält**: överst visar ett mjölkvitt kort butiken och summan. Hela kortet är en knapp som öppnar jämförelsen. Märket "Ni sparar 15 kr" är skillnaden mot den näst billigaste butiken. Det visas bara när butiken på skärmen är billigast, ingen av de två summorna är osäker och båda har pris på samma varor. Är något pris i summorna uppskattat står det "ca", både i märket och framför summan på Lista, på Hem och i jämförelsen. Under summan står hur många varor som saknar pris, när det finns några. Överst i jämförelsen står att man trycker på en butik för att välja den. Saknar butikerna pris på olika många varor står antalet vid varje butik, annars en gång under dem. Fältet för nya varor flyter ovanför dockan, och tangentbordet är öppet mellan varorna. En toast ligger ovanför fältet. Då är fältet mjölkvitt i stället för glas, så att högst två ytor är suddiga samtidigt.

**Hem**: överst ligger ett mjölkvitt kort för kvällens middag. Tallriken är delvis utanför kortet, och texten ligger under den. Hela kortet öppnar receptet, med en pil efter rättens namn som visar det. Bara menyn och raden om varor trycks på för sig. Sista raden i kortet säger hur många av kvällens varor som saknas och leder till listan. Raden under kortet har hela veckans summa och antal. Resten av veckan är en `Carousel` där varje dag är en liten variant av kvällens kort, och hela kortet är en knapp. En dag utan middag har en streckad tallrik och ett plus. Rätter utan dag ligger sist, märkta Extra. Är det bara ett kort fyller det bredden, och pilarna döljs. En pil är dämpad när det inte finns fler kort åt det hållet. Menyn för en rätt har Visa receptet, Byt recept, Flytta till en annan dag och Ta bort från veckan. Nedsatta varor har en rubrik för varje butik, 24 px under det som ligger ovanför, och varje rad har en pil.

**Guiden**: den som just har startat ett hushåll får fyra frågor i stället för appen, så där finns ingen docka. Överst ligger Tillbaka, Steg 2 av 4 och en linje för varje steg, i `pine` till och med det som visas. Svaren ligger i samma mjölkvita kort som i Standardval, Våra recept och Våra butiker. Knappen vidare ligger längst ner med Hoppa över under. I steget om allergier heter den Svara senare, och chipet Vi har inga allergier visas så länge ingen allergi är vald. Sist visas svaren på rader under en stor tallrik. Det som hoppades över ligger på Hem i kortet Kvar att fylla i, med ett kryss som stänger det. Raden om allergier har inget kryss.

**Välkommen till hushållet**: den som går med ser en gång vad ni delar i ett mjölkvitt kort med fyra rader, och ett fält för namnet i ett eget. Sedan kommer Var ska appen öppnas? och sist stegen för hemskärmen, med iPhone och Android i en `Segmented` där den egna mobilen är vald från början. De visas inte i den installerade appen eller efter Hoppa över.

**Så funkar appen**: fyra grupper med text i mjölkvita kort, från Min profil. I guidens sista steg öppnas samma texter i ett ark.

**Gårdagens middag**: dagen efter en planerad rätt ligger ett mjölkvitt kort under kvällens kort, "I går: Laxgryta. Blev den inte av?", med knapparna Vi åt den och Flytta till höger. Flytta öppnar ett ark med veckans lediga dagar. Finns ingen ledig dag har arket bara Nästa vecka. Kortet har samma form som Brukar finnas hemma (`QuestionCard`). På måndagar visas det inte.

**Hems matlådor**: under karusellen ligger ett mjölkvitt kort med veckans matlådor för varje rätt. Det är hopfällt, och öppnat har varje rätt minus och plus med samma gränser som i Planera. Matlådor som ingen rätt har står under raderna, också när kortet är hopfällt. Sist står det att antalet är det planerade. Appen räknar inte uppätna lådor. En vecka utan matlådor har inget kort.

**Skanna**: ett ark med kamerabilden, en tunn ram att hålla koden i och ett mjölkvitt kort för den senaste varan med namn, pris, Ångra och Fel vara. Arket ligger kvar mellan varorna. Kortet har sin plats innan något har skannats, så att kameran inte flyttar sig. En kod räknas igen först när den har varit borta från bilden i ungefär två sekunder. En fråga ersätter kameran, och efter svaret är den på igen.

**Våra recept**: överst ligger sökfältet och två rader chips. Den första väljer Alla, Från nätet eller Egna, och den andra har näringsfiltren. De har stödtextens storlek, så att varje grupp får plats på en rad i 360 px. Gränsen står under dem när ett filter är på. Varje recept är ett mjölkvitt kort med liten tallrik, namn, kcal och källa, så att minst fyra syns samtidigt i 390 × 844. Plusknappen i rubrikraden öppnar ett ark med fältet Klistra in länk och raden Skriv eget. En länk som delas från en annan app öppnar samma ark medan den hämtas. Stängs arket avbryts hämtningen, men en delad länk som inte gick att hämta utan nät är kvar.

**Recept**: receptet är en egen sida som ser ut som ett ark. Tallriken ligger överst, och texten ligger på en mjölkvit yta med arkets rundning över tallrikens nederkant, 190 px ner, så att de första ingredienserna syns direkt. Ytan går ner bakom dockan. Hela receptet kommer upp nerifrån med `--spring-long` medan dockan står still. Mattyp och stil väljs i ett `Sheet`. msk, tsk och dl står i kvartar, och styck och klyftor i halvor, med ca framför när de har avrundats. Under varan står receptets egen rad när mängden är en annan eller raden säger mer, till exempel För 4 portioner: 1 msk riven färsk ingefära.

**Receptformuläret**: egna recept och granskningen av hämtade recept har samma mjölkvita kort för rubrik och tid, ingredienser, steg och mattyp. Vägen tillbaka ligger överst, som på andra undersidor. Det som måste rättas är märkt med en varningsikon och en text om vad som saknas, i terrakotta.

**Hushåll**: överst ligger namnet, medlemmarna och knappen Bjud in någon. Under dem ligger två `BentoCard` bredvid varandra, matkostnaden per vecka, från den första veckan med ett pris, och fördelningen mellan mattyper. Båda har en rad för varje stapel med namn och värde i text, och stapeln under. Den här veckans stapel är `pine` och märkt "nu", eftersom summan kan växa. Era vanligaste rätter har ett kort i hela bredden med liten tallrik och antal. Inställningarna ligger i två mjölkvita kort. Planering och butiker har Standardval, Våra butiker och Köper ofta. Hushåll och konto har Min profil, Byt namn på hushållet och sist Återställ statistiken, så att ingen råkar trycka på den. Medlemmarna har ett eget kort. Ett kort utan historik har bara en kort text om när den kommer.

**Hushålls undersidor**: alla har vägen tillbaka överst, och `Group` är en rubrik med ett mjölkvitt kort under. I Köper ofta står nedsatta varor först, med butik och pris i ett märke. Plusknappen lägger varan på listan. Ligger den redan där visar raden märket "Ligger på listan" och en bock, och knappen gör inget förrän varan är köpt eller borttagen. Min profil har grupperna Du, Utseende, Notiser, Konto och Lämna appen. Våra butiker har ett kort för sökningen och ett för raderna. Vilken produkt ett pris kommer från visas och ändras i ett ark från varan i listan, under Välj rätt produkt. Rätta priset finns bredvid när priset är vårt eget.

**Planera och Standardval**: båda har samma grupper i mjölkvita kort. Först kommer antalen med minus och plus, sedan Hur ofta? med ett `Segmented` för varje mattyp. Under namnet på en mattyp med 1, 2 eller 3 står exakt eller minst i `pine`, och ett tryck på namnet byter. Sist kommer Gärna och Pris med små chips. Är både Snabbt och Långkok valda och veckan inte har någon middag på helgen står det i stödtext under Gärna: Långkok läggs på helgen, och den här veckan har ingen middag då. När Budget i kronor eller Så billigt som möjligt är valt ligger en `toggle` längst ner i Pris: Tillåt dyrare rätt på helgen, med en rad under om vilken dag det gäller. Planera visar bara en sammanfattning i ett kort, med en kort rad för varje sorts val, tills någon trycker på Ändra för veckan. Under den har bara Planera ett kort för Behöver ätas upp, med ett fält, Lägg till och ett chip med kryss för varje vara, till exempel Grädde 2 dl. Har veckan börjat kan en mattyp få färre rätter än ni har valt, och då står det i stödtext under valen: Färre vego, eftersom tre dagar är kvar. Hitta recept ligger kvar 12 px ovanför dockan när valen inte får plats. Standardval har också ett hopfällt kort för allergier och ogillat. När Planera är längst ner är det 40 px mellan Hitta recept och dockan.

**Välj recept**: varje förslag är ett mjölkvitt kort med liten tallrik och namn, och under namnet en stödrad för varje grupp av fakta: tid och matlådor, pris, sedan kcal per portion och källa. I priser och kcal står talet och enheten alltid på samma rad. Ett valt recept har en ram i `pine` och en bock i stället för plus. Veckans dagar ligger kvar överst, och antalet valda och Till inköpslistan ligger kvar ovanför dockan. Utan felmeddelande är det fältet 44 px högt, och det ligger 8 px från dockan, så att det inte ser ut som en docka till. En dag att fylla har en streckad ring, och en dag som har gått utan rätt har ingen ring och `muted` text. Uppfyller receptet något som är valt under Gärna står det i nästa stödrad, till exempel Snabbt, enkelt. En rätt som använder något som behöver ätas upp har en stödrad om det, till exempel Använder upp purjo. Överst står vilka varor som ingen rätt i veckan använder. Där står också hur många matlådor som saknar rätt. Kortet Matlådor och sedan Rensa veckan ligger sist, under förslagen, så att minst ett helt förslag syns i 360 × 741. Medan kortet är öppet står matlådorna som saknar rätt där i stället för överst, så att raderna inte flyttar sig under fingret. Direkt efter förslagen ligger textknappen Hitta fler på nätet, med en rad ovanför om hur det går. Budgeten, matlådorna och förklaringen till för få recept har varsitt kort. Får helgens rätt vara dyrare står det i budgetkortet, och under Om summan på listan, vad den rätten kostar.

**Logga in, inbjudan och Hushåll i appen**: fälten ligger högt upp i ett mjölkvitt kort, så att tangentbordet inte täcker dem, och knappen kommer direkt under kortet. På Logga in syns också knappen ovanför tangentbordet. I Skapa konto står det mellan fälten och knappen vad som sparas, så där ligger knappen längre ner. Den som inte har något hushåll skriver koden i ett likadant kort. Under det ligger Försök igen, Logga ut och Radera mitt konto som rader i ett kort, och sist konto-id för den som driver appen. Var ska appen öppnas? har samma rader. Hushåll i appen har en rad för varje hushåll med namn, antal personer och prisval. Under knappen för att bjuda in ligger kortet Räcker dagens hämtningar? med en rad för varje siffra.

**Näring och pris**: receptet visar näring per portion under ingredienserna. Under siffrorna står att de är ungefärliga, om de är ett spann och vilka varor som appen är osäker på. Varor som räknas som en liknande, och kryddor och annat som inte räknas, ligger i den hopfällda raden Så är det räknat. Förslagen och Våra recept visar kcal per portion bland fakta under namnet, och källan under listan. Är någon rad uppskattad är värdet ett spann, "450–600 kcal/portion". Kan en rad vara vad som helst står det "minst 450 kcal/portion". Priset på ett recept står per portion, "ca 30 kr/portion". Kalorisnålt, Proteinrikt och Fiberrikt är filter i Våra recept och önskemål i Planera och Standardval. Gränsen står under knapparna när något av dem är valt. I Planera och Standardval står källan också där. Sammanfattningen av valen har varken gräns eller källa, så att den blir kort.

## Undvik

Gradienter, glas på kort eller i flera lager, emojis, ikoner i färgade rutor, stockfoton, chattbubblor, påhittade citat och slogans. Lägg inte till ett komponentbibliotek med eget utseende.

## Tallriken

Varje recept visas som en tecknad tallrik sedd uppifrån, aldrig som foto. Det gäller även egna recept.

- Kant (r 49), botten (r 38,5) och enkla former för råvarorna i en 100 x 100 viewBox.
- Kanterna är salvia, terrakotta, ockra eller benvitt. Bottnarna är dimblå eller salvia i mellanton, eftersom både ljus och mörk mat syns mot dem. Vilken tallrik det blir beror på receptets huvudråvara.
- `plates.test.ts` räknar ut att varje råvara skiljer sig från varje botten. Titta ändå i listans storlek när en färg ändras.
- I appen byggs tallriken av titeln och receptets största råvaror. Samma recept ger alltid samma tallrik.
- Titeln avgör vilken sorts rätt det är. En soppa eller gryta fyller tallriken med såsens färg, en gratäng, paj, pizza, pannkaka eller tortilla ritas som sig själv, och i en bowl eller sallad får varje råvara sin del. Annars ligger huvudråvaran till höger med två tillbehör bredvid.
- Det som står i titeln syns alltid. En okänd råvara ritas bara när det inte finns annat än garnering att rita. Hellre få tydliga former än många.
- Titta på alla på sidan `/tallrikar` när något ändras.
- Den är dekor (`aria-hidden`), eftersom receptets namn alltid står bredvid.

## Texter

Kort och vardagligt, svenska. Knappar säger vad som händer: "Hitta recept", "Lägg i veckan". Fel säger vad som hände och vad man kan göra. Uppskattade priser skrivs med "ca".
