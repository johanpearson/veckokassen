/**
 * Which food in Livsmedelsverket's database a kind of ware is most like, written as in nutrition-wares.ts but with what the name ends with.
 * Only for a recipe that is shown with a span. After a change, run `npm run foods`.
 */
export const roughWareTable = `
  oxfilé | 949
  entrecôte | 960
  entrecote | 960
  ryggbiff | 946
  biff | 946
  biffar | 946
  rostbiff | 957
  fransyska | 957
  innanlår | 954
  nötkött | 961
  oxkött | 961
  grytbitar | 961
  högrev | 961
  bringa | 947
  oxsvans | 947
  kalvkött | 938
  lammfärs | 925 | 1 dl = 90 g
  lammkött | 5067
  lammstek | 924
  lammkotletter | 921
  älgfärs | 3323
  viltfärs | 3323
  kycklingfärs | 1174
  fläskfärs | 2499
  köttfärs | 2499
  färs | 2499
  sojafärs | 905
  kött | 961
  skav | 967
  ankbröst | 1151
  kyckling | 1167 | 1 st = 1200 g
  kycklinglår | 1167
  kycklingbröst | 1173 | 1 st = 175 g
  innerfilé | 1173
  kalkon | 1173
  korv | 1508 | 1 st = 70 g
  korvar | 1508 | 1 st = 70 g
  chorizo | 1513 | 1 st = 75 g
  salami | 1498
  parmaskinka | 1008
  prosciutto | 1008
  pancetta | 1003
  skinka | 1010
  kassler | 1006
  fläsk | 991
  fläskkött | 978
  karré | 978
  kotlett | 971 | 1 st = 125 g
  kotletter | 971 | 1 st = 125 g
  revbensspjäll | 991
  köttbullar | 1102 | 1 st = 14 g
  lax | 1255 | 1 st = 125 g, utan avfall
  laxbitar | 1255 | utan avfall
  laxsida | 1255 | 1 st = 1000 g, utan avfall
  gravad lax | 1285
  torsk | 1246 | 1 st = 125 g, utan avfall
  torskrygg | 1246 | 1 st = 150 g, utan avfall
  torskryggfiléer | 1246 | 1 st = 150 g, utan avfall
  sej | 1202 | 1 st = 125 g, utan avfall
  sejrygg | 1202 | 1 st = 125 g, utan avfall
  gös | 1263 | 1 st = 125 g, utan avfall
  hälleflundra | 1203 | 1 st = 125 g, utan avfall
  fisk | 1246 | 1 st = 125 g, utan avfall
  fiskfilé | 1246 | 1 st = 125 g, utan avfall
  fiskgratängbitar | 1246 | utan avfall
  sill | 1241 | utan avfall
  makrill | 1289 | utan avfall
  tonfisk | 1278
  musslor | 1385 | utan avfall
  kräftstjärtar | 6168
  scampi | 1395 | utan avfall
  krabba | 1398
  tofu | 905
  svamp | 333
  svampar | 333
  kantareller | 333
  kål | 370
  vitkålshuvud | 370 | 1 st = 1000 g
  blomkål | 322 | 1 st = 700 g
  blomkålshuvud | 322 | 1 st = 700 g
  grönkål | 337
  pak choi | 370
  kålrot | 288
  jordärtskockor | 287
  rödbetor | 294
  squash | 362
  pumpa | 353
  mango | 574
  sparris | 331
  sallat | 3938
  salladshuvud | 3938
  salladsmix | 3938
  ruccola | 2561
  spenat | 4941
  schalottenlök | 344 | 1 st = 30 g
  chili | 351 | 1 st = 15 g
  chilifrukt | 351 | 1 st = 15 g
  körsbärstomater | 364 | 1 st = 12 g
  cocktailtomater | 364 | 1 st = 12 g
  passata | 422
  grönsaker | 387
  päron | 583
  ananas | 550
  russin | 610
  dadlar | 603
  bönor | 3816
  torkade bönor | 879 | 1 dl = 80 g
  torkade kidneybönor | 879 | 1 dl = 80 g
  sojabönor | 3816
  linser | 884 | 1 dl = 85 g
  ärtor | 374
  oliver | 402
  majskorn | 400
  vin | 1908
  öl | 1906
  ketchup | 1969
  chilisås | 2007
  sås | 1971
  soja | 6682
  vinäger | 1966
  olja | 3418 | 1 dl = 92 g
  margarin | 29 | 1 dl = 95 g
  smör- & rapsolja | 29 | 1 dl = 95 g
  nötter | 1576 | 1 dl = 60 g
  cashewnötter | 1557 | 1 dl = 60 g
  jordnötter | 1561 | 1 dl = 60 g
  mandel | 1575 | 1 dl = 65 g
  pinjenötter | 3071 | 1 dl = 65 g
  frön | 1574 | 1 dl = 60 g
  choklad | 2054
  tahini | 3602 | 1 dl = 105 g
  pesto | 2004 | 1 dl = 100 g
  sylt | 3147 | 1 dl = 110 g
  gelé | 3147 | 1 dl = 120 g
  lingon | 3147 | 1 dl = 110 g
  mjöl | 1941 | 1 dl = 60 g
  potatismjöl | 1945 | 1 dl = 75 g
  maizena | 1945 | 1 dl = 55 g
  mandelmjöl | 6087 | 1 dl = 45 g
  gryn | 702 | 1 dl = 60 g
  panko | 188 | 1 dl = 30 g
  couscous | 831 | 1 dl = 75 g
  quinoa | 7025 | 1 dl = 75 g
  nudlar | 870
  risnudlar | 4447
  glasnudlar | 819
  penne | 845 | 1 dl = 40 g
  fusilli | 845 | 1 dl = 40 g
  makaroner | 845 | 1 dl = 40 g
  tagliatelle | 845
  ris | 2481 | 1 dl = 85 g
  smördeg | 1641
  filodeg | 1642
  bröd | 3791 | 1 dl = 20 g
  baguette | 3791 | 1 st = 250 g
  tortilla | 5974 | 1 st = 40 g
  krutonger | 188 | 1 dl = 20 g
  grädde | 1715 | 1 dl = 98 g
  havregrädde | 1717 | 1 dl = 101 g
  kokosgrädde | 7266 | 1 dl = 98 g
  smetana | 1719 | 1 dl = 100 g
  aioli | 50 | 1 dl = 95 g
  kvarg | 75 | 1 dl = 100 g
  haloumi | 100
  brie | 92
  getost | 111
  ricotta | 7022
  mascarpone | 101
  färskost | 107 | 1 dl = 100 g
  pecorino | 103 | 1 dl = 40 g
  yoghurt | 6113 | 1 dl = 103 g
  havredryck | 700 | 1 dl = 100 g
`;
