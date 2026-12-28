/**
 * Which food in Livsmedelsverket's database each ware is, chosen by hand. One per line, with a name that products.ts has:
 *
 *   name | the food's number | what else to know, if anything
 *
 * "1 dl = 92 g": our own approximate weight, for what prices.ts has no weight for.
 * "utan avfall": the food is the whole fish or has its shell, but the ware does not.
 * "okokt": the values are for the dry ware, so a row with a cooked one is not counted.
 * "skalade": only counted when the row says that they are peeled.
 *
 * Never add one that is only similar. These have none that is certain, so a recipe with one of them gets no nutrition:
 * hel kyckling, fläskkarré and fläskkotletter (with or without bone), lövbiff, kokt skinka, fetaost, lagrad ost, bröd, knäckebröd, müsli, flingor,
 * salladslök, schalottenlök, kapris, salsa, barbecuesås, röd currypasta, rårörda lingon, balsamvinäger, risvinäger, juice, kaffe and te.
 * After a change, run `npm run foods`, which fetches the values into foods.ts.
 */
export const wareTable = `
  auberginer | 372
  avokado | 320
  bananer | 553
  färsk basilika | 379
  broccoli | 325
  champinjoner | 333
  färska champinjoner | 333
  citron | 559
  färsk dill | 377
  fänkål | 336
  färsk ingefära | 2269
  färsk babyspenat | 4941
  gräslök | 378
  färsk gräslök | 378
  lök | 344
  paprika | 392
  sötpotatis | 3765
  grön paprika | 350
  gul lök | 344
  gurka | 339
  haricots verts | 331
  färsk koriander | 7193
  lime | 572
  morötter | 289
  palsternackor | 290
  färsk persilja | 352
  potatis | 4457
  mjölig potatis | 4457
  purjolök | 354
  rotselleri | 292
  röd paprika | 351
  rödlök | 4947
  sallad | 3938
  selleri | 321
  sockerärtor | 359
  tomater | 364
  vitkål | 370
  vitlök | 371
  zucchini | 362
  äpplen | 588
  bacon | 1003
  blandfärs | 2499
  falukorv | 1487
  fläskfilé | 970
  grytbitar av nöt | 961
  högrev | 953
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
  keso | 70
  matlagningsgrädde | 1717 | 1 dl = 101 g
  matyoghurt | 6113
  mjölk | 123 | 1 dl = 103 g
  mozzarella | 2255
  ost | 96
  parmesan | 103
  smör | 29
  tzatziki | 2144
  yoghurt | 124 | 1 dl = 103 g
  ägg | 1225
  äggula | 1226 | 1 st = 17 g
  äggulor | 1226 | 1 st = 17 g
  bakpulver | 1981
  basmatiris | 2475 | okokt
  bulgur | 829 | okokt
  cashewnötter | 1557
  dijonsenap | 1973
  flingsalt | 2883
  havssalt | 1977
  olja | 3418 | 1 dl = 92 g
  havregryn | 702
  fisksås | 6675 | 1 dl = 120 g
  fryst spenat | 361
  frysta blåbär | 556
  frysta gröna ärtor | 374
  gurkmeja | 7198
  hamburgerbröd | 3818
  honung | 1896
  inlagda rödbetor | 319
  japansk soja | 6682 | 1 dl = 115 g
  jasminris | 2477 | okokt
  jordnötssmör | 1559
  kanel | 2306
  ketchup | 1969
  kidneybönor | 3816
  kikärtor | 3815
  kokosmjölk | 7266 | 1 dl = 98 g
  krossade tomater | 422
  lasagneplattor | 845 | okokt
  majonnäs | 50
  majs | 400
  majsstärkelse | 1945
  mald koriander | 7197
  olivolja | 35 | 1 dl = 92 g
  pasta | 845 | okokt
  pitabröd | 193
  rapsolja | 2189 | 1 dl = 92 g
  ris | 2481 | okokt
  risottoris | 2057 | okokt
  rödvinsvinäger | 1966 | 1 dl = 101 g
  röda linser | 884 | okokt
  salt | 1975
  senap | 1972
  sesamfrön | 1573
  sesamolja | 38 | 1 dl = 92 g
  sirap | 1894
  socker | 1892
  soltorkade tomater i olja | 4938
  spaghetti | 845 | okokt
  spiskummin | 7199
  ströbröd | 188
  svarta bönor | 3817
  svarta oliver | 402
  tomatpuré | 410
  tonfisk i vatten | 1278
  torkade gula ärtor | 891 | okokt
  torkade vita bönor | 879 | okokt
  tortillabröd | 5974
  vetemjöl | 1941
  vitvinsvinäger | 1966 | 1 dl = 101 g
  äggnudlar | 870 | okokt
  äppelcidervinäger | 1967 | 1 dl = 101 g
`;

/** Too little of them is eaten to matter, and most are not in the database. A row with one of them never stops the counting, and is named when it had an amount. */
export const leftOut: ReadonlySet<string> = new Set(
  `
    basilika, chiliflakes, curry, dill, fiskfond, flingsalt, färsk basilika, färsk dill, färsk gräslök, färsk koriander, färsk persilja, garam masala,
    grillspett, gräslök, grönsaksfond, gurkmeja, havssalt, kalvfond, kanel, koriander, kryddpeppar, kryddpepparkorn, kummin, kycklingfond, lagerblad,
    mald koriander, paprikapulver, peppar, persilja, saffran, salt, spiskummin, svartpeppar, torkad mejram, torkad oregano, torkad timjan, vitpeppar`
    .trim()
    .split(/,\s+/u),
);
