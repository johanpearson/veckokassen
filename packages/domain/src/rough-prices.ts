import { byEnding } from "./by-ending.ts";
import { everydayPrices } from "./everyday-prices.ts";
import { nonFoodPrices } from "./non-food-prices.ts";
import { isLeftOutWare } from "./nutrition-wares.ts";
import { estimatedPrices } from "./prices.ts";
import { namesOfProducts, productFor } from "./products.ts";
import { type Price, readPrices } from "./read-prices.ts";
import { type Contents, contentsOf } from "./ware-contents.ts";

/**
 * Our own rough estimates for kinds of wares, written as in prices.ts but with what the name ends with.
 * A ware that is not in prices.ts gets the price of the longest ending that fits, here, in everyday-prices.ts, in non-food-prices.ts or among the names in prices.ts.
 * Without a price for every ware, a dear recipe looks the same as a cheap one, and then the planner cannot choose. The dear wares matter the most.
 */
const kinds = readPrices(`
  oxfilé | 500 g | 250 kr
  oxfiléer | 500 g | 250 kr
  lammfilé | 500 g | 180 kr
  renfilé | 500 g | 250 kr
  hjortfilé | 500 g | 200 kr
  rådjursfilé | 500 g | 250 kr
  entrecôte | 500 g | 170 kr
  entrecote | 500 g | 170 kr
  ryggbiff | 500 g | 160 kr
  biff | 500 g | 130 kr
  biffar | 500 g | 130 kr
  rostbiff | 500 g | 130 kr
  fransyska | 1 kg | 180 kr
  innanlår | 1 kg | 180 kr
  nötkött | 1 kg | 170 kr
  oxkött | 1 kg | 170 kr
  grytbitar | 1 kg | 170 kr
  bringa | 1 kg | 150 kr
  oxsvans | 1 kg | 150 kr
  kalvkött | 1 kg | 200 kr
  kalvfärs | 500 g | 85 kr
  lammfärs | 500 g | 90 kr
  lammkött | 1 kg | 220 kr
  lammstek | 1 kg | 200 kr
  viltfärs | 500 g | 90 kr
  älgfärs | 500 g | 90 kr
  kycklingfärs | 500 g | 60 kr
  fläskfärs | 500 g | 50 kr
  sojafärs | 300 g | 35 kr
  färs | 500 g | 60 kr
  älgkött | 1 kg | 220 kr
  viltkött | 1 kg | 220 kr
  skav | 240 g | 75 kr
  ankbröst | 300 g | 110 kr
  kycklingbröst | 700 g | 85 kr | 1 st = 175 g
  kyckling | 1 kg | 85 kr | 1 st = 1200 g
  innerfilé | 600 g | 85 kr
  kycklingfile | 700 g | 85 kr | 1 st = 175 g
  kalkon | 1 kg | 110 kr
  kycklinglår | 1 kg | 50 kr | 1 st = 250 g
  korv | 400 g | 40 kr | 1 st = 70 g
  korvar | 400 g | 40 kr | 1 st = 70 g
  chorizo | 300 g | 40 kr | 1 st = 75 g
  salsiccia | 300 g | 45 kr | 1 st = 75 g
  baconskivor | 140 g | 17 kr | 1 st = 14 g
  bacontärningar | 140 g | 17 kr
  pastrami | 100 g | 35 kr
  flankstek | 1 kg | 180 kr
  märgpipa | 1 kg | 70 kr | 1 st = 250 g
  märgpipor | 1 kg | 70 kr | 1 st = 250 g
  lägg | 1 kg | 70 kr
  lammlägg | 1 kg | 130 kr | 1 st = 400 g
  kalvlägg | 1 kg | 130 kr
  kycklingvinge | 1 kg | 50 kr | 1 st = 90 g
  kycklingvingar | 1 kg | 50 kr | 1 st = 90 g
  kycklingben | 1 kg | 50 kr | 1 st = 120 g
  parmaskinka | 80 g | 35 kr
  prosciutto | 80 g | 35 kr
  lufttorkad skinka | 80 g | 35 kr
  skinka | 400 g | 45 kr
  pancetta | 140 g | 35 kr
  salami | 100 g | 30 kr
  kassler | 800 g | 70 kr
  fläsk | 500 g | 55 kr
  fläskkött | 1 kg | 90 kr
  karré | 1 kg | 90 kr
  kotletter | 500 g | 55 kr | 1 st = 125 g
  kotlett | 500 g | 55 kr | 1 st = 125 g
  lammkotletter | 500 g | 150 kr | 1 st = 90 g
  revbensspjäll | 1 kg | 90 kr
  köttbullar | 1 kg | 65 kr | 1 st = 14 g
  kött | 1 kg | 150 kr
  lax | 500 g | 110 kr | 1 st = 125 g
  rökt lax | 200 g | 60 kr
  gravad lax | 200 g | 60 kr
  laxsida | 1 kg | 200 kr | 1 st = 1000 g
  torsk | 400 g | 75 kr | 1 st = 125 g
  kolja | 400 g | 75 kr | 1 st = 125 g
  torskrygg | 400 g | 120 kr | 1 st = 150 g
  sej | 400 g | 55 kr | 1 st = 125 g
  gös | 400 g | 130 kr | 1 st = 125 g
  hälleflundra | 400 g | 180 kr | 1 st = 125 g
  fisk | 400 g | 70 kr | 1 st = 125 g
  fiskfilé | 400 g | 70 kr | 1 st = 125 g
  torskryggfiléer | 400 g | 120 kr | 1 st = 150 g
  sejrygg | 400 g | 70 kr | 1 st = 125 g
  fiskgratängbitar | 400 g | 60 kr
  laxbitar | 500 g | 110 kr
  böckling | 300 g | 45 kr | 1 st = 100 g
  sill | 400 g | 50 kr
  sillfiléer | 400 g | 50 kr | 1 st = 60 g
  strömming | 500 g | 45 kr | 1 st = 30 g
  strömmingsfiléer | 500 g | 55 kr | 1 st = 30 g
  makrill | 125 g | 20 kr
  tonfisk | 1 burk | 18 kr | 120 g = 1 burk
  musslor | 1 kg | 70 kr
  kräftstjärtar | 300 g | 60 kr
  scampi | 400 g | 90 kr
  krabba | 1 burk | 40 kr | 120 g = 1 burk
  hummer | 1 st | 250 kr | 500 g = 1 st
  löjrom | 80 g | 180 kr
  stenbitsrom | 80 g | 30 kr
  sardeller | 50 g | 25 kr | 1 st = 4 g
  sardellfiléer | 50 g | 25 kr | 1 st = 4 g
  ansjovis | 125 g | 25 kr | 1 st = 8 g
  räka | 200 g | 45 kr | 1 st = 10 g
  kräfta | 1 kg | 130 kr | 1 st = 45 g
  kräftor | 1 kg | 130 kr | 1 st = 45 g
  tofu | 400 g | 30 kr
  svampar | 250 g | 30 kr | 1 st = 40 g
  svamp | 250 g | 30 kr | 1 st = 15 g
  kantareller | 200 g | 60 kr
  kål | 1 st | 25 kr | 1 kg = 1 st
  vitkålshuvud | 1 st | 22 kr | 1 kg = 1 st
  blomkålshuvud | 1 st | 28 kr | 700 g = 1 st
  pak choi | 1 st | 15 kr | 200 g = 1 st
  jordärtskockor | 500 g | 30 kr | 1 st = 60 g
  kålrot | 1 st | 20 kr | 800 g = 1 st
  rädisor | 1 knippe | 15 kr | 125 g = 1 knippe
  pepparrot | 100 g | 20 kr | 1 dl = 40 g
  päron | 1 st | 6 kr | 160 g = 1 st
  ananas | 1 st | 25 kr | 900 g = 1 st
  russin | 250 g | 20 kr | 1 dl = 60 g
  dadlar | 250 g | 30 kr | 1 st = 8 g
  aprikoser | 250 g | 35 kr | 1 dl = 70 g, 1 st = 8 g
  juice | 1 l | 25 kr
  citronjuice | 200 ml | 18 kr
  limejuice | 200 ml | 20 kr
  blomkål | 1 st | 28 kr | 700 g = 1 st
  grönkål | 200 g | 25 kr
  chili | 1 st | 8 kr | 15 g = 1 st
  chilifrukt | 1 st | 8 kr | 15 g = 1 st
  chilifrukter | 1 st | 8 kr | 15 g = 1 st
  färskpotatis | 1 kg | 35 kr | 1 st = 50 g
  rödbetor | 1 kg | 20 kr | 1 st = 100 g
  squash | 1 st | 12 kr | 250 g = 1 st
  pumpa | 1 st | 35 kr | 1 kg = 1 st
  bananer | 1 st | 4 kr | 120 g = 1 st
  apelsin | 1 st | 6 kr | 200 g = 1 st
  bär | 250 g | 35 kr | 1 dl = 60 g
  mango | 1 st | 20 kr | 300 g = 1 st
  sparris | 1 knippe | 35 kr | 250 g = 1 knippe
  sallat | 1 st | 20 kr | 350 g = 1 st
  salladshuvud | 1 st | 20 kr | 350 g = 1 st
  salladsmix | 65 g | 20 kr
  ruccola | 65 g | 18 kr
  spenat | 65 g | 17 kr
  tomater | 500 g | 22 kr | 1 st = 100 g
  passerade tomater | 500 g | 14 kr
  tomatpassata | 500 g | 14 kr
  passata | 500 g | 14 kr
  majskorn | 1 burk | 12 kr | 285 g = 1 burk
  hela tomater | 1 burk | 12 kr | 400 g = 1 burk
  hackade tomater | 1 burk | 10 kr | 400 g = 1 burk
  körsbärstomater | 250 g | 22 kr | 1 st = 12 g
  grönsaker | 500 g | 28 kr
  ingefära | 100 g | 10 kr | 1 dl = 50 g, 1 cm = 5 g
  bönor | 1 burk | 12 kr | 240 g = 1 burk
  torkade bönor | 500 g | 25 kr | 1 dl = 80 g
  torkade kidneybönor | 500 g | 25 kr | 1 dl = 80 g
  sojabönor | 400 g | 25 kr
  linser | 500 g | 25 kr | 1 dl = 85 g
  ärtor | 600 g | 18 kr | 1 dl = 60 g
  oliver | 350 g | 25 kr | 1 dl = 60 g
  buljong | 6 l | 22 kr
  buljongtärning | 12 st | 22 kr
  buljongtärningar | 12 st | 22 kr
  fond | 180 ml | 28 kr
  vin | 750 ml | 90 kr
  öl | 500 ml | 15 kr
  krydda | 1 förpackning | 20 kr | 35 g = 1 förpackning, 35 st = 1 förpackning
  kryddmix | 1 förpackning | 15 kr | 35 g = 1 förpackning
  chiliflingor | 1 förpackning | 25 kr | 35 g = 1 förpackning
  kryddor | 1 förpackning | 20 kr | 35 g = 1 förpackning, 35 st = 1 förpackning
  rosmarin | 1 förpackning | 20 kr | 20 g = 1 förpackning
  timjan | 1 förpackning | 20 kr | 20 g = 1 förpackning
  oregano | 1 förpackning | 20 kr | 20 g = 1 förpackning
  basilika | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  basilikablad | 1 kruka | 20 kr | 2 dl = 1 kruka, 30 st = 1 kruka
  dill | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  gräslök | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  koriander | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  persilja | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  örter | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  mynta | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  sås | 250 ml | 28 kr
  soja | 250 ml | 30 kr
  sriracha | 250 ml | 35 kr
  currypasta | 110 g | 25 kr | 1 dl = 105 g
  chilipasta | 110 g | 25 kr | 1 dl = 105 g
  miso | 300 g | 50 kr | 1 dl = 110 g
  misopasta | 300 g | 50 kr | 1 dl = 110 g
  sambal oelek | 200 g | 20 kr
  vinäger | 300 ml | 25 kr
  margarin | 500 g | 30 kr | 1 dl = 95 g
  smör- & rapsolja | 600 g | 50 kr | 1 dl = 95 g
  nötter | 200 g | 40 kr | 1 dl = 60 g
  jordnötter | 200 g | 20 kr | 1 dl = 60 g
  mandel | 200 g | 35 kr | 1 dl = 65 g
  pinjenötter | 100 g | 55 kr | 1 dl = 65 g
  frön | 250 g | 30 kr | 1 dl = 60 g
  choklad | 100 g | 25 kr
  tahini | 300 g | 45 kr | 1 dl = 105 g
  pesto | 190 g | 30 kr | 1 dl = 100 g
  sylt | 400 g | 28 kr | 1 dl = 110 g
  gelé | 300 g | 30 kr | 1 dl = 120 g
  mjöl | 1 kg | 25 kr | 1 dl = 60 g
  gryn | 1 kg | 25 kr | 1 dl = 60 g
  couscous | 500 g | 25 kr | 1 dl = 75 g
  quinoa | 500 g | 40 kr | 1 dl = 75 g
  panko | 200 g | 25 kr | 1 dl = 30 g
  maizena | 400 g | 22 kr | 1 dl = 55 g
  tortellini | 250 g | 28 kr
  ravioli | 250 g | 28 kr
  nudlar | 250 g | 18 kr
  penne | 500 g | 15 kr | 1 dl = 40 g
  fusilli | 500 g | 15 kr | 1 dl = 40 g
  tagliatelle | 500 g | 20 kr
  makaroner | 500 g | 12 kr | 1 dl = 40 g
  gnocchi | 500 g | 25 kr
  jäst | 50 g | 5 kr
  krutonger | 150 g | 18 kr | 1 dl = 20 g
  deg | 400 g | 28 kr
  baguette | 1 st | 18 kr | 250 g = 1 st
  tortilla | 8 st | 22 kr | 40 g = 1 st
  tacoskal | 12 st | 22 kr
  chips | 200 g | 25 kr
  grädde | 5 dl | 28 kr
  havregrädde | 2,5 dl | 16 kr
  kokosgrädde | 1 burk | 18 kr | 4 dl = 1 burk
  dryck | 1 l | 20 kr
  smetana | 2 dl | 18 kr
  aioli | 250 g | 28 kr | 1 dl = 95 g
  kvarg | 500 g | 25 kr | 1 dl = 100 g
  haloumi | 200 g | 30 kr
  cheddar | 200 g | 35 kr | 1 dl = 40 g
  gruyère | 200 g | 60 kr | 1 dl = 40 g
  manchego | 150 g | 50 kr | 1 dl = 40 g
  gorgonzola | 150 g | 35 kr | 1 dl = 60 g
  brie | 200 g | 35 kr
  getost | 150 g | 38 kr
  ricotta | 250 g | 28 kr
  mascarpone | 250 g | 32 kr
  färskost | 200 g | 25 kr | 1 dl = 100 g
  pecorino | 150 g | 50 kr | 1 dl = 40 g
  yoghurt | 1 kg | 28 kr | 1 dl = 100 g
`);

const nameIn = (name: string) => (estimatedPrices.has(name) ? name : productFor(name)?.name);
/** Those in prices.ts under all their names. Ours come last, so that they win. */
const prices = new Map<string, Price>([
  ...namesOfProducts.flatMap((name) => {
    const price = estimatedPrices.get(nameIn(name) ?? "");
    return price ? [[name, price] as const] : [];
  }),
  ...kinds,
  ...everydayPrices,
  ...nonFoodPrices,
]);
const kindOf = byEnding(prices.keys());

/** shortcut: a dear cut costs as any other of the same animal, add it to the kinds when it matters. */
const ofAnimal = { fisk: "fisk", kyckling: "kycklingfilé", nöt: "kött", fläsk: "fläskkött", annat: "kött" } as const;

/** "hokifilé" has no ending here, but the app knows that it is fish. */
function byAnimal(contents: Contents): Price | undefined {
  const [animal] = typeof contents === "string" ? [] : contents;
  return animal && prices.get(ofAnimal[animal]);
}

/** undefined when nothing about the name is known. For "smör eller margarin" it is the first that is. */
export const roughPrice = (name: string): Price | undefined =>
  name.split(" eller ").map((each) => prices.get(kindOf(each) ?? (isLeftOutWare(each) ? "krydda" : "")) ?? byAnimal(contentsOf({ name: each }))).find(Boolean);

/**
 * Also true for what we do not know, since most of what a household buys on the list is food.
 * shortcut: goes by the ending, so "hundmat lax" is food, add the first word if households write that.
 */
export const isFood = (name: string): boolean => name.split(" eller ").some((each) => !nonFoodPrices.has(kindOf(each) ?? ""));
