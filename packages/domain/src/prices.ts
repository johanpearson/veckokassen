import { readPrices } from "./read-prices.ts";

/**
 * Our own estimates, never taken from a shop. One product per line, with the name that it has in products.ts:
 *
 *   name | what one package holds | what it costs | how other measures are converted, if they can be
 *
 * "1 dl = 85 g" also gives spoons, since a deciliter is always the same number of them.
 * Stores often give the weight of a piece, a pot or a can. Ours is approximate, and for beans, corn and tuna without the brine.
 * What a household has paid is saved for the package here. If a package changes, a migration must remove its rows in corrected_prices.
 * Without a conversion, an amount in another measure gets no price. That is better than a guess.
 */
export const estimatedPrices = readPrices(`
  auberginer | 1 st | 18 kr | 300 g = 1 st
  avokado | 1 st | 12 kr | 160 g = 1 st
  basilika | 1 kruka | 20 kr | 1 knippe = 1 kruka, 20 g = 1 kruka
  färsk basilika | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  broccoli | 1 st | 18 kr | 250 g = 1 st
  champinjoner | 250 g | 20 kr | 1 st = 15 g
  färska champinjoner | 250 g | 20 kr | 1 st = 15 g
  citron | 1 st | 8 kr | 100 g = 1 st
  dill | 1 kruka | 20 kr | 1 knippe = 1 kruka, 20 g = 1 kruka
  färsk dill | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  fänkål | 1 st | 20 kr | 300 g = 1 st
  färsk ingefära | 100 g | 10 kr | 1 dl = 50 g, 1 cm = 5 g
  färsk babyspenat | 65 g | 17 kr
  gräslök | 1 kruka | 20 kr | 1 knippe = 1 kruka, 20 g = 1 kruka
  färsk gräslök | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  lök | 1 kg | 15 kr | 1 st = 120 g
  paprika | 1 st | 14 kr | 150 g = 1 st
  schalottenlök | 250 g | 20 kr | 1 st = 30 g
  sötpotatis | 1 st | 12 kr | 300 g = 1 st
  grön paprika | 1 st | 14 kr | 150 g = 1 st
  gul lök | 1 kg | 15 kr | 1 st = 120 g
  gurka | 1 st | 18 kr | 350 g = 1 st
  haricots verts | 250 g | 25 kr
  koriander | 1 kruka | 20 kr | 1 knippe = 1 kruka, 20 g = 1 kruka
  färsk koriander | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  lime | 1 st | 6 kr | 60 g = 1 st
  morötter | 1 kg | 15 kr | 1 st = 100 g
  palsternackor | 500 g | 18 kr | 1 st = 150 g
  persilja | 1 kruka | 20 kr | 1 knippe = 1 kruka, 20 g = 1 kruka
  färsk persilja | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  potatis | 2 kg | 28 kr | 1 st = 100 g
  mjölig potatis | 2 kg | 32 kr | 1 st = 100 g
  purjolök | 1 st | 15 kr | 200 g = 1 st
  rotselleri | 1 st | 25 kr | 600 g = 1 st
  röd paprika | 1 st | 14 kr | 150 g = 1 st
  rödlök | 500 g | 15 kr | 1 st = 120 g
  sallad | 1 st | 20 kr | 350 g = 1 st
  salladslök | 1 knippe | 14 kr | 5 st = 1 knippe, 100 g = 1 knippe
  selleri | 1 st | 20 kr | 10 stjälkar = 1 st, 400 g = 1 st
  sockerärtor | 200 g | 28 kr
  tomater | 500 g | 22 kr | 1 st = 100 g
  vitkål | 1 st | 22 kr | 1 kg = 1 st
  vitlök | 1 st | 8 kr | 10 klyftor = 1 st, 45 g = 1 st
  zucchini | 1 st | 12 kr | 250 g = 1 st
  äpplen | 1 st | 5 kr | 150 g = 1 st
  bacon | 140 g | 17 kr
  blandfärs | 500 g | 60 kr
  falukorv | 800 g | 45 kr
  fläskfilé | 600 g | 75 kr
  fläskkarré | 1 kg | 90 kr
  fläskkotletter | 4 st | 55 kr | 125 g = 1 st
  grytbitar av nöt | 500 g | 75 kr
  hel kyckling | 1 st | 80 kr | 1,5 kg = 1 st
  högrev | 1 kg | 140 kr
  kokt skinka | 400 g | 40 kr
  kycklingfilé | 700 g | 85 kr | 1 st = 175 g
  kycklingklubbor | 1 kg | 50 kr | 1 st = 120 g
  kycklinglår med ben | 1 kg | 50 kr | 1 st = 250 g
  kycklinglårfilé | 600 g | 75 kr | 1 st = 100 g
  laxfilé | 500 g | 100 kr | 1 st = 125 g
  lövbiff | 500 g | 95 kr
  nötfärs | 500 g | 75 kr
  rimmat sidfläsk | 500 g | 55 kr
  räkor | 200 g | 45 kr
  torskfilé | 400 g | 65 kr | 1 st = 100 g
  crème fraiche | 2 dl | 15 kr
  fast tofu | 400 g | 30 kr
  fetaost | 150 g | 22 kr
  gräddfil | 3 dl | 14 kr
  halloumi | 200 g | 30 kr
  keso | 500 g | 30 kr
  lagrad ost | 500 g | 65 kr | 1 dl = 40 g
  matlagningsgrädde | 2,5 dl | 15 kr
  matyoghurt | 1 kg | 28 kr | 1 dl = 100 g
  mjölk | 1 l | 15 kr
  mozzarella | 125 g | 12 kr | 1 st = 125 g
  ost | 500 g | 55 kr | 1 dl = 40 g, 1 skiva = 10 g
  parmesan | 200 g | 50 kr | 1 dl = 40 g
  smör | 500 g | 60 kr | 1 dl = 95 g
  tzatziki | 200 g | 20 kr | 1 dl = 100 g
  ägg | 10 st | 35 kr | 60 g = 1 st
  bakpulver | 200 g | 18 kr | 1 dl = 95 g
  balsamvinäger | 250 ml | 25 kr
  barbecuesås | 500 ml | 30 kr
  basmatiris | 1 kg | 35 kr | 1 dl = 85 g
  bröd | 500 g | 28 kr | 1 skiva = 35 g
  bulgur | 1 kg | 30 kr | 1 dl = 80 g
  cashewnötter | 200 g | 40 kr | 1 dl = 65 g
  chiliflakes | 40 g | 25 kr | 1 dl = 40 g
  curry | 35 g | 20 kr | 1 dl = 45 g
  dijonsenap | 200 g | 20 kr | 1 dl = 105 g
  fiskfond | 180 ml | 28 kr
  flingsalt | 250 g | 25 kr | 1 dl = 80 g
  havssalt | 600 g | 20 kr | 1 dl = 120 g
  olja | 1 l | 35 kr
  peppar | 35 g | 25 kr | 1 dl = 50 g
  fisksås | 200 ml | 25 kr
  fryst spenat | 500 g | 20 kr
  frysta blåbär | 500 g | 40 kr | 1 dl = 60 g
  frysta gröna ärtor | 600 g | 18 kr | 1 dl = 60 g
  garam masala | 35 g | 22 kr | 1 dl = 45 g
  grillspett | 50 st | 15 kr
  grönsaksfond | 180 ml | 28 kr
  gurkmeja | 40 g | 22 kr | 1 dl = 60 g
  hamburgerbröd | 8 st | 22 kr | 50 g = 1 st
  honung | 500 g | 50 kr | 1 dl = 140 g
  inlagda rödbetor | 700 g | 22 kr
  japansk soja | 250 ml | 40 kr
  jasminris | 1 kg | 35 kr | 1 dl = 85 g
  jordnötssmör | 350 g | 35 kr | 1 dl = 110 g
  kalvfond | 180 ml | 28 kr
  kanel | 40 g | 18 kr | 1 dl = 50 g
  kapris | 100 g | 20 kr | 1 dl = 60 g
  ketchup | 1 kg | 28 kr | 1 dl = 110 g
  kidneybönor | 1 burk | 10 kr | 240 g = 1 burk
  kikärtor | 1 burk | 10 kr | 240 g = 1 burk
  kokosmjölk | 1 burk | 16 kr | 4 dl = 1 burk
  krossade tomater | 1 burk | 10 kr | 400 g = 1 burk
  kryddpeppar | 35 g | 20 kr | 1 dl = 50 g
  kryddpepparkorn | 35 g | 22 kr | 15 st = 1 g
  kummin | 35 g | 18 kr | 1 dl = 50 g
  kycklingfond | 180 ml | 28 kr
  lagerblad | 1 förpackning | 18 kr | 30 st = 1 förpackning
  lasagneplattor | 500 g | 25 kr | 1 st = 20 g
  majonnäs | 400 g | 28 kr | 1 dl = 95 g
  majs | 1 burk | 12 kr | 285 g = 1 burk
  majsstärkelse | 400 g | 22 kr | 1 dl = 55 g
  mald koriander | 35 g | 20 kr | 1 dl = 40 g
  olivolja | 500 ml | 70 kr
  paprikapulver | 45 g | 20 kr | 1 dl = 45 g
  pasta | 500 g | 15 kr | 1 dl = 40 g
  pitabröd | 6 st | 20 kr | 60 g = 1 st
  rapsolja | 1 l | 35 kr
  ris | 1 kg | 28 kr | 1 dl = 85 g
  risottoris | 1 kg | 45 kr | 1 dl = 90 g
  risvinäger | 250 ml | 28 kr
  rårörda lingon | 400 g | 28 kr | 1 dl = 110 g
  röd currypasta | 110 g | 25 kr | 1 dl = 105 g
  röda linser | 500 g | 22 kr | 1 dl = 85 g
  rödvinsvinäger | 300 ml | 22 kr
  saffran | 0,5 g | 30 kr
  salsa | 250 ml | 22 kr
  salt | 1 kg | 14 kr | 1 dl = 120 g
  senap | 500 g | 25 kr | 1 dl = 105 g
  sesamfrön | 100 g | 20 kr | 1 dl = 60 g
  sesamolja | 250 ml | 45 kr
  sirap | 750 g | 28 kr | 1 dl = 140 g
  socker | 1 kg | 15 kr | 1 dl = 90 g
  soltorkade tomater i olja | 280 g | 35 kr | 1 dl = 60 g
  spaghetti | 500 g | 14 kr
  spiskummin | 35 g | 20 kr | 1 dl = 45 g
  ströbröd | 400 g | 18 kr | 1 dl = 60 g
  svarta bönor | 1 burk | 12 kr | 240 g = 1 burk
  svarta oliver | 350 g | 22 kr | 1 dl = 60 g
  svartpeppar | 35 g | 25 kr | 1 dl = 50 g
  tomatpuré | 200 g | 14 kr | 1 dl = 110 g
  tonfisk i vatten | 1 burk | 16 kr | 120 g = 1 burk
  torkad mejram | 8 g | 18 kr | 1 dl = 10 g
  torkad oregano | 10 g | 18 kr | 1 dl = 15 g
  torkad timjan | 15 g | 18 kr | 1 dl = 20 g
  torkade gula ärtor | 500 g | 18 kr | 1 dl = 85 g
  torkade vita bönor | 500 g | 22 kr | 1 dl = 80 g
  tortillabröd | 8 st | 22 kr | 40 g = 1 st
  vetemjöl | 2 kg | 22 kr | 1 dl = 60 g
  vitpeppar | 35 g | 25 kr | 1 dl = 50 g
  vitvinsvinäger | 300 ml | 22 kr
  äggnudlar | 250 g | 18 kr
  äppelcidervinäger | 500 ml | 25 kr
`);

/** The names of everything that has a price. */
export const estimatedWares: readonly string[] = [...estimatedPrices.keys()];
