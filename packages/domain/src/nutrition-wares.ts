/**
 * Which food in Livsmedelsverket's database each ware is, chosen by hand. One per line, with a name that products.ts has:
 *
 *   name | the food's number | what else to know, if anything
 *
 * "1 dl = 92 g", "1 st = 180 g" or "1 skiva = 15 g": our own approximate weight, for what prices.ts has no weight for.
 * "utan avfall": the food is the whole fish or has its shell, but the ware does not.
 * "skalade": only counted when the row says that they are peeled.
 *
 * "säger ben": only counted when the row says whether it has bones, since they are a large part of the weight.
 * "som lingonsylt": the food is only similar, and the recipe says what the ware was counted as. Only when that can not change a portion much.
 *
 * These have no food that is close enough, so a recipe with one of them gets no nutrition:
 * hel kyckling (depends on the skin), högrev (only has values without its fat), knäckebröd, müsli, flingor,
 * schalottenlök, juice, kaffe and te.
 * After a change, run `npm run foods`, which fetches the values into foods.ts.
 */
export const wareTable = `
  auberginer | 372
  avokado | 320
  bananer | 553 | 1 st = 180 g
  färsk basilika | 379
  broccoli | 325
  champinjoner | 333
  färska champinjoner | 333
  citron | 559
  färsk dill | 377
  fänkål | 336
  färsk ingefära | 2269
  färsk babyspenat | 4941 | 1 dl = 15 g
  gräslök | 378
  färsk gräslök | 378
  lök | 344 | 1 dl = 60 g
  paprika | 392
  sötpotatis | 3765
  grön paprika | 350
  gul lök | 344 | 1 dl = 60 g
  gurka | 339
  haricots verts | 331
  färsk koriander | 7193
  lime | 572
  morötter | 289 | 1 dl = 45 g
  palsternackor | 290
  färsk persilja | 352
  potatis | 4457
  mjölig potatis | 4457
  purjolök | 354 | 1 dl = 40 g
  rotselleri | 292
  röd paprika | 351
  rödlök | 4947 | 1 dl = 60 g
  sallad | 3938
  selleri | 321
  sockerärtor | 359
  tomater | 364
  vitkål | 370 | 1 dl = 35 g
  vitlök | 371
  zucchini | 362
  äpplen | 588
  bacon | 1003 | 1 skiva = 15 g
  blandfärs | 2499
  falukorv | 1487
  fläskfilé | 970
  grytbitar av nöt | 961
  kycklingfilé | 1173
  kycklingklubbor | 1171
  kycklinglår med ben | 1167
  kycklinglårfilé | 1174
  laxfilé | 1255 | utan avfall
  nötfärs | 951
  rimmat sidfläsk | 991
  räkor | 1395 | utan avfall, skalade
  torskfilé | 1246 | utan avfall
  crème fraiche | 1719 | 1 dl = 100 g
  filmjölk | 114 | 1 dl = 103 g
  fast tofu | 905
  gräddfil | 1713 | 1 dl = 103 g
  halloumi | 100
  keso | 70 | 1 dl = 100 g
  matlagningsgrädde | 1717 | 1 dl = 101 g
  matyoghurt | 6113
  mjölk | 123 | 1 dl = 103 g
  mozzarella | 2255 | 1 dl = 50 g
  ost | 96
  parmesan | 103
  smör | 29
  tzatziki | 2144
  yoghurt | 124 | 1 dl = 103 g
  ägg | 1225
  äggula | 1226 | 1 st = 17 g
  äggulor | 1226 | 1 st = 17 g
  bakpulver | 1981
  basmatiris | 2475
  bulgur | 829
  cashewnötter | 1557
  dijonsenap | 1973
  flingsalt | 2883
  havssalt | 1977
  olja | 3418 | 1 dl = 92 g
  havregryn | 702 | 1 dl = 35 g
  fisksås | 6675 | 1 dl = 120 g
  fryst spenat | 361
  frysta blåbär | 556
  frysta gröna ärtor | 374
  gurkmeja | 7198
  hamburgerbröd | 3818
  honung | 1896
  inlagda rödbetor | 319
  japansk soja | 6682 | 1 dl = 115 g
  jasminris | 2477
  jordnötssmör | 1559
  kanel | 2306
  ketchup | 1969
  kidneybönor | 3816 | 1 dl = 70 g
  kikärtor | 3815 | 1 dl = 70 g
  kokosmjölk | 7266 | 1 dl = 98 g
  krossade tomater | 422 | 1 dl = 100 g
  lasagneplattor | 845
  majonnäs | 50
  majs | 400 | 1 dl = 65 g
  majsstärkelse | 1945
  mald koriander | 7197
  olivolja | 35 | 1 dl = 92 g
  pasta | 845
  pitabröd | 193
  rapsolja | 2189 | 1 dl = 92 g
  ris | 2481
  risottoris | 2057
  rödvinsvinäger | 1966 | 1 dl = 101 g
  röda linser | 884
  salt | 1975
  senap | 1972
  sesamfrön | 1573
  sesamolja | 38 | 1 dl = 92 g
  sirap | 1894
  socker | 1892
  soltorkade tomater i olja | 4938
  spaghetti | 845
  spiskummin | 7199
  ströbröd | 188
  svarta bönor | 3817 | 1 dl = 70 g
  svarta oliver | 402 | 1 st = 4 g
  tomatpuré | 410
  tonfisk i vatten | 1278
  torkade gula ärtor | 891
  torkade vita bönor | 879
  tortillabröd | 5974
  vetemjöl | 1941
  vitvinsvinäger | 1966 | 1 dl = 101 g
  äggnudlar | 870
  äppelcidervinäger | 1967 | 1 dl = 101 g
  balsamvinäger | 1966 | 1 dl = 101 g, som vanlig vinäger
  barbecuesås | 1971 | 1 dl = 115 g, som grillsås
  bröd | 3791 | som vitt formbröd
  fetaost | 94 | 1 dl = 60 g, som salladsost
  fläskkarré | 978 | säger ben
  fläskkotletter | 971 | som kotlett med fettkant
  kokt skinka | 1010 | som rökt skinka
  lagrad ost | 97 | 1 skiva = 10 g, som hårdost
  lövbiff | 954 | som innanlår av nöt
  risvinäger | 1966 | 1 dl = 101 g, som vanlig vinäger
  rårörda lingon | 3147 | som lingonsylt
  salladslök | 354 | 1 dl = 30 g, som purjolök
  salsa | 462 | 1 dl = 105 g, som tomatsalsa
`;

/**
 * Too little of them is eaten to matter, and most are not in the database. A row with one of them never stops the counting, and is named when it had an amount.
 * Written without words like "torkad" and "mald", except when the ware without it is something else, like mald ingefära.
 */
const leftOut: ReadonlySet<string> = new Set(
  `
    basilika, cayennepeppar, chiliflakes, chilipulver, citronpeppar, curry, dill, dragon, fiskfond, flingsalt, fänkålsfrön, garam masala, grovsalt,
    gräslök, grönsaksfond, gurkmeja, havssalt, hummerfond, hönsfond, kalvfond, kanel, kanelstång, kanelstänger, kapris, kardemumma, koriander, korianderfrön,
    kryddnejlika, kryddnejlikor, kryddpeppar, kryddpepparkorn, kummin, kycklingfond, körvel, lagerblad, lökpulver, mald ingefära, mejram, muskot,
    muskotnöt, oregano, oxfond, paprikapulver, peppar, persilja, rosmarin, rosépeppar, röd currypasta, saffran, salt, salvia, skaldjursfond, spiskummin, stjärnanis,
    svampfond, svartpeppar, timjan, viltfond, vitlökspulver, vitpeppar, örtsalt`
    .trim()
    .split(/,\s+/u),
);

export const isLeftOutWare = (name: string) => leftOut.has(name) || leftOut.has(name.replace(/^(?:torka|färsk|mal|rökt|hel|koncentrera)\p{L}* /u, ""));
