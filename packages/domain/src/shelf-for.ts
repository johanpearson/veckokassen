import { byEnding } from "./by-ending.ts";
import { everydayPrices } from "./everyday-prices.ts";
import { nonFoodPrices } from "./non-food-prices.ts";
import { namesOfProducts, productFor, type ShopGroup, shopGroups } from "./products.ts";

/** What the name of a kind of ware ends with, for those that products.ts does not have. The longest one that fits decides, so "kokosgrädde" is no cream. */
const endings: Readonly<Record<ShopGroup, string>> = {
  produce: `
    ananas, apelsin, apelsiner, basilikablad, blomkål, blomkålshuvud, blåbär, bär, chili, chilifrukt, chilifrukter, citronbalsam, citrongräs, clementiner, druvor, färsk dragon, färsk oregano, färsk rosmarin,
    färsk salvia, färsk timjan, färska kryddor, färsk gurkmeja, färsk majs, färska aprikoser, färska bönor, färska lingon, gröna bönor, granatäpple, grapefrukt, groddar, grönsaker, hallon, ingefära, jordgubbar, jordärtskockor, kantareller, kiwi, kål, kålrot, majskolvar, mandariner,
    mango, melon, mynta, nektariner, pak choi, passionsfrukt, pepparrot, persikor, plommon, pumpa, purjo, päron, ramslök, ruccola, rucola, rädisor, rättika, rödbeta, rödbetor, salladshuvud,
    salladsmix, sallat, satsumas, spansk peppar, sparris, spenat, squash, svamp, svampar, vitkålshuvud, örter`,
  meat: `
    anka, ankbröst, biff, biffar, blodpudding, bringa, burgare, böckling, chorizo, crabsticks, entrecote, entrecôte, file, filé, filéer, fisk, fiskbullar, fiskgratängbitar, fläsk, fransyska, färs, färsk tonfisk, grytbitar, gös,
    hummer, hälleflundra, innanlår, isterband, kalkon, karré, kassler, kaviar, kolja, korv, korvar, kotlett, kotletter, krabba, kräftstjärtar, kyckling, kycklingbröst, kycklinglår, kycklingsallad, kött, köttbullar, lax,
    laxbitar, laxsida, lägg, löjrom, makrill, medwurst, musslor, oxsvans, pancetta, parmaskinka, pastej, prosciutto, pulled pork, pålägg, potatissallad, revbensspjäll, räksallad, röding, salami, scampi, sej, sejrygg, sill,
    skagenröra, skav, skinka, spädgris, stek, surimi, torsk, torskrygg, vildsvin`,
  dairy: `
    a-fil, bregott, brie, cheddar, cream cheese, gorgonzola, gouda, gruyère, grädde, haloumi, jäst, kvarg, lätta, manchego, margarin, mascarpone, messmör, pecorino, philadelphia, proteinpudding,
    ricotta, smetana, tofu, äggvita, äggvitor`,
  pantry: `
    aioli, aprikoser, baguette, bostongurka, buljong, buljongtärning, buljongtärningar, bönor, chiliflingor, chips, choklad, chutney, couscous, currypasta, dadlar, deg, dragon, dryck, enbär, fond, frön, fusilli, gelé, gnocchi, gryn,
    hackade tomater, hela tomater, jordnötter, kaprisbär, katrinplommon, klyftpotatis, kokosgrädde, krutonger, krydda, kryddmix, kryddor, lingon, linser, maizena, majskorn, makaroner, mandel, mandelsmör, miso, mix, mjöl,
    nudlar, nötter, oliver, oregano, panko, passata, passerade tomater, penne, pesto, pressgurka, quinoa, quorn, quornfilé, quornfärs, ravioli, rosmarin, russin, saltgurka, salvia, sambal oelek, sauce, smör- & rapsolja,
    smörgåsgurka, soja, sojafärs, sriracha, surkål, sylt, sås, tacoskal, tagliatelle, tahini, timjan, tomatpassata, tonfisk, torrjäst, tortellini, tortilla, tranbär, vegobiff, vegoburgare, vegofärs, vegokorv, vin, vinäger, ärtor,
    ättiksgurka, öl`,
  other: `
    badanka, badolja, badsvamp, blomfrön, duschgelé, duscholja, fotfil, fågelfrön, gräsfrön, hästgodis, kompost, lampolja, makeupsvamp, massageolja, motorolja, möbelolja, nagelfil, rakgelé, skursvamp, smörjolja,
    träolja, tvättnötter`,
};

const shelves = new Map<string, ShopGroup>([
  ...[...nonFoodPrices.keys()].map((name) => [name, "other"] as const),
  ...namesOfProducts.map((name) => [name, productFor(name)?.group ?? "other"] as const),
  ...shopGroups.flatMap((group) => endings[group].trim().split(/,\s+/u).map((ending) => [ending, group] as const)),
]);
const endingOf = byEnding(shelves.keys());
/** What is left there is bread, sweets, drinks and frozen dishes. */
const everydayKind = byEnding(everydayPrices.keys());

/** Also of fish and berries, what keeps is with the other dry, frozen and canned wares. */
const keeps = /(?:^| )(?:fryst|frysta|frusen|frusna|inlagd|inlagda|kondenserad|konserverad|krossad|krossade|konserverade|picklad|picklade|rostad|rostade|syltad|syltade|soltorkad|soltorkade|torkad|torkade|torkat|mald|malen)(?: |$)| på burk$| i egen saft$/u;

/**
 * Where in the shop an unknown ware probably is. A guess, so it must never say what the ware contains, see allergies and nutrition.
 * shortcut: goes by the last word, so "mald nötfärs" and "linolja" are in the pantry, add the name above if households write one that lands wrong.
 */
export function shelfFor(name: string): ShopGroup {
  // "kattmat tonfisk", but "ljus sirap" is light.
  const [first = ""] = name.split(" ");
  if (first !== "ljus" && nonFoodPrices.has(first)) return "other";
  const shelf = shelves.get(endingOf(name) ?? "") ?? (everydayKind(name) ? "pantry" : "other");
  return shelf !== "other" && keeps.test(name) ? "pantry" : shelf;
}
