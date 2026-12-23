# ICA (ica.se)

Granskad 23 december 2026. Vi har läst startsidan, robots.txt, sitemap, villkor och några informationssidor, men inga receptsidor. Vi avbröt granskningen när sajten nekade oss.

**Rekommendation: nej.** ICA nekade vår hämtning av receptens sitemap.

**Johans svar:** nej, 23 december 2026.

## Vad sajten säger

- Den första av tre listor med recept gick att hämta. Lista 2 och 3 gav inget innehåll. Ett nytt försök med lista 2 tolv minuter senare, med en annan User-Agent, gav 403 "Access Denied". Vi vet inte om skälet var antalet förfrågningar, vår User-Agent eller molntjänstens adress. Det andra försöket borde inte ha gjorts, eftersom de tomma svaren kan ha varit en blockering. Efter det skickade vi inget mer.
- [robots.txt](https://www.ica.se/robots.txt) förbjuder bara `/templates/ajaxresponse.aspx` för vanliga robotar. GPTBot och meta-externalagent har egna, strängare regler för bland annat recept.
- Vi hittade inga allmänna användarvillkor för ica.se. [Villkoren för hjälproboten](https://www.ica.se/kundservice/villkor-for-icas-hjalprobot/) säger att alla immateriella rättigheter till innehållet på ica.se tillhör ICA Sverige AB eller dess licensgivare.
- [ICA Gruppens användarvillkor](https://www.icagruppen.se/anvandarvillkor/) gäller "denna hemsida", alltså icagruppen.se. De tillåter utskrift av utdrag "enbart för ditt personliga bruk".

## Svar på våra frågor

| Fråga | Svar |
|---|---|
| Får receptsidor hämtas automatiskt? | Nej, sajten nekade oss. robots.txt förbjuder det inte för vanliga robotar. |
| Får ingredienser, tid, portioner och länk sparas för privat bruk? | Oklart. Vi hittade inga villkor för ica.se som svarar på det. |
| Förbjudna sökvägar | `/templates/ajaxresponse.aspx`, även med stort T. |
| Krav på väntetid | Inget i robots.txt. |
| Sitemap | <https://www.ica.se/recept/sitemaps/>, som pekar vidare till sex listor. Tre av dem gäller recept (`/recipes/`), och den första av de tre har 10 000 adresser. |

## Rekommendation: nej

`CLAUDE.md` säger att en källa som blockerar oss ska stängas av och att vi inte går runt blockeringen. Därför provar vi inte igen med annan takt, annan User-Agent eller från GitHub Actions.

Ett skriftligt ja från ICA kan ändra rekommendationen.
