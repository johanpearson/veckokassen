import { readPrices } from "./read-prices.ts";

/**
 * Our own rough estimates for what people buy besides what recipes need, written as in rough-prices.ts. Never taken from a shop.
 * Some are here only because their ending means something else, as "kaffebönor" and "maskinsalt".
 * They are not in prices.ts, since every ware there is searched for in each store, and Primat has a limit.
 */
export const everydayPrices = readPrices(`
  kaffe | 450 g | 65 kr | 1 dl = 35 g
  kaffebönor | 450 g | 80 kr
  snabbkaffe | 200 g | 70 kr
  kaffekapslar | 1 förpackning | 40 kr
  te | 1 förpackning | 30 kr
  örtte | 1 förpackning | 30 kr
  tepåsar | 1 förpackning | 30 kr
  o'boy | 450 g | 40 kr
  chokladdryck | 450 g | 40 kr
  saft | 1 l | 28 kr
  citronsaft | 200 ml | 18 kr
  limesaft | 200 ml | 20 kr
  läsk | 1,5 l | 20 kr
  cola | 1,5 l | 22 kr
  cola zero | 1,5 l | 22 kr
  pepsi | 1,5 l | 20 kr
  pepsi max | 1,5 l | 20 kr
  fanta | 1,5 l | 22 kr
  sprite | 1,5 l | 22 kr
  loka | 1,5 l | 14 kr
  ramlösa | 1,5 l | 15 kr
  mineralvatten | 1,5 l | 14 kr
  bubbelvatten | 1,5 l | 14 kr
  kolsyrat vatten | 1,5 l | 14 kr
  energidryck | 1 burk | 16 kr | 500 ml = 1 burk
  sportdryck | 500 ml | 20 kr
  proteindryck | 1 st | 25 kr | 330 ml = 1 st
  iste | 1,5 l | 25 kr
  smoothie | 750 ml | 35 kr
  lättöl | 1 burk | 9 kr | 330 ml = 1 burk
  folköl | 1 burk | 14 kr | 500 ml = 1 burk
  cider | 1 burk | 15 kr | 330 ml = 1 burk
  alkoholfritt vin | 750 ml | 55 kr
  glögg | 750 ml | 45 kr
  julmust | 1,4 l | 20 kr
  risifrutti | 1 st | 12 kr | 175 g = 1 st
  a-fil | 1 l | 18 kr
  drickyoghurt | 1 l | 30 kr
  proteinpudding | 1 st | 22 kr | 200 g = 1 st
  chokladpudding | 1 st | 12 kr | 120 g = 1 st
  kaffegrädde | 2 dl | 14 kr
  bregott | 600 g | 60 kr | 1 dl = 95 g
  lätta | 600 g | 35 kr | 1 dl = 95 g
  gouda | 500 g | 55 kr | 1 dl = 40 g, 1 skiva = 10 g
  mjukost | 250 g | 32 kr
  räkost | 250 g | 32 kr
  messmör | 250 g | 25 kr
  cream cheese | 200 g | 25 kr | 1 dl = 100 g
  philadelphia | 200 g | 28 kr | 1 dl = 100 g
  vaniljsås | 250 ml | 20 kr
  limpa | 1 st | 30 kr | 700 g = 1 st
  toast | 500 g | 25 kr | 1 skiva = 35 g
  formfranska | 500 g | 25 kr | 1 skiva = 35 g
  knäckebröd | 500 g | 28 kr | 1 skiva = 12 g
  korvbröd | 10 st | 18 kr | 28 g = 1 st
  frallor | 6 st | 25 kr | 60 g = 1 st
  bullar | 6 st | 30 kr | 50 g = 1 st
  skorpor | 400 g | 25 kr
  kakor | 1 förpackning | 22 kr | 200 g = 1 förpackning
  ballerina | 1 förpackning | 20 kr | 190 g = 1 förpackning
  digestive | 400 g | 22 kr | 1 st = 14 g
  digestivekex | 400 g | 22 kr | 1 st = 14 g
  kex | 200 g | 20 kr | 1 st = 7 g
  smörgåsrån | 1 förpackning | 18 kr
  pepparkakor | 300 g | 28 kr | 1 st = 6 g
  sockerkaka | 1 st | 30 kr | 400 g = 1 st
  muffins | 6 st | 35 kr
  wienerbröd | 1 st | 15 kr | 80 g = 1 st
  ostkaka | 1 förpackning | 45 kr
  cheesecake | 1 förpackning | 55 kr
  tårta | 1 st | 100 kr
  semlor | 1 st | 30 kr
  croissanter | 1 st | 12 kr | 60 g = 1 st
  kaviar | 1 förpackning | 28 kr | 190 g = 1 förpackning
  löjromskaviar | 80 g | 180 kr
  leverpastej | 200 g | 20 kr
  pastej | 200 g | 25 kr
  medwurst | 150 g | 25 kr
  prickig korv | 150 g | 25 kr
  hamburgerkött | 100 g | 25 kr
  pålägg | 150 g | 25 kr
  marmelad | 400 g | 30 kr | 1 dl = 120 g
  äppelmos | 700 g | 25 kr | 1 dl = 105 g
  nutella | 400 g | 45 kr | 1 dl = 110 g
  makrill i tomatsås | 1 burk | 18 kr | 125 g = 1 burk
  skagenröra | 200 g | 32 kr
  räksallad | 200 g | 30 kr
  hummus | 200 g | 25 kr | 1 dl = 100 g
  banan | 1 st | 4 kr | 120 g = 1 st
  apelsiner | 1 kg | 28 kr | 1 st = 200 g
  clementiner | 1 kg | 30 kr | 1 st = 80 g
  satsumas | 1 kg | 30 kr | 1 st = 80 g
  mandariner | 1 kg | 30 kr | 1 st = 80 g
  druvor | 500 g | 35 kr | 1 st = 5 g
  kiwi | 1 st | 5 kr | 80 g = 1 st
  melon | 1 st | 30 kr | 1 kg = 1 st
  vattenmelon | 1 st | 50 kr | 3 kg = 1 st
  jordgubbar | 250 g | 35 kr | 1 dl = 60 g, 1 st = 12 g
  hallon | 250 g | 30 kr | 1 dl = 50 g, 1 st = 4 g
  frysta hallon | 500 g | 45 kr | 1 dl = 50 g
  lingon | 500 g | 40 kr | 1 dl = 55 g
  persikor | 1 st | 7 kr | 130 g = 1 st
  nektariner | 1 st | 7 kr | 130 g = 1 st
  plommon | 500 g | 28 kr | 1 st = 40 g
  granatäpple | 1 st | 20 kr | 300 g = 1 st
  grapefrukt | 1 st | 9 kr | 350 g = 1 st
  passionsfrukt | 1 st | 9 kr | 40 g = 1 st
  torkad frukt | 250 g | 35 kr
  brysselkål | 500 g | 28 kr | 1 st = 15 g
  surkål | 500 g | 25 kr | 1 dl = 60 g
  majskolvar | 2 st | 25 kr | 200 g = 1 st
  snackpaprika | 200 g | 25 kr | 1 st = 30 g
  snackmorötter | 250 g | 18 kr
  rucola | 65 g | 18 kr
  rättika | 1 st | 20 kr | 400 g = 1 st
  zucchiniblommor | 1 förpackning | 40 kr
  ätliga blommor | 1 förpackning | 30 kr
  ananas i egen saft | 1 burk | 18 kr | 340 g = 1 burk
  groddar | 100 g | 18 kr | 1 dl = 25 g
  färska kryddor | 1 kruka | 20 kr | 1 knippe = 1 kruka, 2 dl = 1 kruka, 20 g = 1 kruka
  vegobullar | 300 g | 35 kr | 1 st = 14 g
  vegokorv | 280 g | 38 kr | 1 st = 70 g
  vegofärs | 400 g | 38 kr
  burgare | 4 st | 50 kr | 115 g = 1 st
  nuggets | 400 g | 45 kr | 1 st = 20 g
  isterband | 400 g | 40 kr | 1 st = 100 g
  pannbiff | 500 g | 50 kr | 1 st = 100 g
  leverbiff | 500 g | 45 kr | 1 st = 100 g
  julskinka | 2 kg | 160 kr
  pulled pork | 500 g | 65 kr
  fiskpinnar | 450 g | 40 kr | 1 st = 30 g
  fiskbullar | 1 burk | 28 kr | 375 g = 1 burk
  fiskgratäng | 400 g | 40 kr
  crabsticks | 250 g | 25 kr
  surimi | 250 g | 25 kr
  blodpudding | 500 g | 20 kr | 1 skiva = 40 g
  pytt i panna | 1 kg | 40 kr
  glass | 1 l | 40 kr
  piggelin | 1 förpackning | 35 kr
  isglass | 1 förpackning | 35 kr
  glassbåtar | 1 förpackning | 40 kr
  glasstrutar | 1 förpackning | 40 kr
  pizza | 1 st | 35 kr | 350 g = 1 st
  billys | 1 st | 18 kr | 170 g = 1 st
  piroger | 1 st | 15 kr | 100 g = 1 st
  färdigrätt | 1 st | 45 kr
  färdigmat | 1 st | 45 kr
  lasagne | 1 förpackning | 45 kr
  färsk lasagne | 250 g | 25 kr
  pommes frites | 1 kg | 28 kr
  pommes | 1 kg | 28 kr
  klyftpotatis | 900 g | 30 kr
  rösti | 600 g | 30 kr | 1 st = 60 g
  potatisbullar | 700 g | 25 kr | 1 st = 40 g
  potatisklyftor | 900 g | 30 kr
  rotmos | 1 förpackning | 25 kr
  pizzabotten | 1 förpackning | 28 kr
  potatismos | 1 förpackning | 25 kr
  vårrullar | 500 g | 40 kr | 1 st = 60 g
  pannkakor | 600 g | 30 kr | 1 st = 60 g
  plättar | 600 g | 30 kr
  soppa | 500 g | 25 kr
  nyponsoppa | 1 l | 25 kr
  blåbärssoppa | 1 l | 25 kr
  sushi | 1 st | 90 kr
  müsli | 750 g | 40 kr | 1 dl = 45 g
  granola | 450 g | 45 kr | 1 dl = 45 g
  flingor | 500 g | 35 kr | 1 dl = 15 g
  cornflakes | 500 g | 30 kr | 1 dl = 12 g
  kalaspuffar | 500 g | 45 kr | 1 dl = 15 g
  frosties | 375 g | 40 kr | 1 dl = 15 g
  florsocker | 500 g | 16 kr | 1 dl = 60 g
  farinsocker | 500 g | 16 kr | 1 dl = 80 g
  pärlsocker | 500 g | 18 kr | 1 dl = 80 g
  vaniljsocker | 160 g | 20 kr | 1 dl = 65 g
  sötningsmedel | 1 förpackning | 35 kr
  bikarbonat | 200 g | 18 kr | 1 dl = 100 g
  kakao | 200 g | 40 kr | 1 dl = 40 g
  blockchoklad | 200 g | 35 kr
  kokos | 200 g | 20 kr | 1 dl = 35 g
  kokosflingor | 200 g | 20 kr | 1 dl = 35 g
  gelatinblad | 1 förpackning | 20 kr | 10 st = 1 förpackning
  marsipan | 200 g | 30 kr
  vaniljkräm | 1 förpackning | 22 kr
  strössel | 1 förpackning | 20 kr
  tårtbottnar | 1 förpackning | 25 kr
  pannkaksmix | 1 förpackning | 25 kr
  ättika | 500 ml | 14 kr
  dressing | 300 ml | 25 kr
  brunsås | 250 ml | 20 kr
  pastasås | 400 g | 28 kr | 1 dl = 100 g
  tabasco | 60 ml | 35 kr
  guacamole | 200 g | 28 kr | 1 dl = 100 g
  vita bönor i tomatsås | 1 burk | 12 kr | 400 g = 1 burk
  saltgurka | 700 g | 28 kr | 1 dl = 65 g, 1 st = 40 g
  ättiksgurka | 700 g | 28 kr | 1 dl = 65 g, 1 st = 40 g
  smörgåsgurka | 700 g | 28 kr | 1 dl = 65 g
  inlagd gurka | 700 g | 28 kr | 1 dl = 65 g
  bostongurka | 400 g | 25 kr | 1 dl = 105 g
  rostad lök | 200 g | 18 kr | 1 dl = 25 g
  ajvar | 350 g | 30 kr | 1 dl = 105 g
  ostbågar | 200 g | 25 kr
  popcorn | 1 förpackning | 20 kr
  dip | 1 förpackning | 10 kr
  dippmix | 1 förpackning | 10 kr
  dipmix | 1 förpackning | 10 kr
  salta pinnar | 1 förpackning | 15 kr
  godis | 200 g | 30 kr
  lösgodis | 500 g | 50 kr
  chokladkaka | 200 g | 40 kr
  mjölkchoklad | 200 g | 40 kr
  chokladbollar | 1 förpackning | 30 kr
  tuggummi | 1 förpackning | 20 kr
  lakrits | 1 förpackning | 25 kr
  klubbor | 1 förpackning | 25 kr
  halstabletter | 1 förpackning | 20 kr
  tablettask | 1 st | 12 kr
  marshmallows | 1 förpackning | 25 kr
  proteinbars | 1 st | 25 kr
  barer | 1 förpackning | 30 kr
  riskakor | 1 förpackning | 18 kr | 130 g = 1 förpackning
  majskakor | 1 förpackning | 18 kr | 130 g = 1 förpackning
  fruktsnacks | 1 förpackning | 25 kr
  polkagrisar | 1 förpackning | 30 kr
  blöjor | 1 förpackning | 90 kr
  våtservetter | 1 förpackning | 20 kr
  barnmat | 1 burk | 16 kr | 190 g = 1 burk
  barnmatsburkar | 1 burk | 16 kr | 190 g = 1 burk
  klämmis | 1 st | 14 kr
  gröt | 1 förpackning | 40 kr
  välling | 1 förpackning | 75 kr
  modersmjölksersättning | 1 förpackning | 130 kr
  napp | 1 förpackning | 60 kr
  nappar | 1 förpackning | 60 kr
  babyolja | 1 förpackning | 35 kr
  toapapper | 1 förpackning | 55 kr
  toalettpapper | 1 förpackning | 55 kr
  hushållspapper | 1 förpackning | 45 kr
  servetter | 1 förpackning | 25 kr
  näsdukar | 1 förpackning | 22 kr
  tandkräm | 1 förpackning | 25 kr
  tandborste | 1 st | 25 kr
  tandborstar | 1 st | 25 kr
  tandtråd | 1 förpackning | 35 kr
  munskölj | 1 förpackning | 50 kr
  schampo | 1 förpackning | 40 kr
  balsam | 1 förpackning | 40 kr
  duschkräm | 1 förpackning | 30 kr
  tvål | 1 förpackning | 25 kr
  deodorant | 1 förpackning | 35 kr
  deo | 1 förpackning | 35 kr
  bindor | 1 förpackning | 30 kr
  trosskydd | 1 förpackning | 25 kr
  tamponger | 1 förpackning | 40 kr
  rakhyvlar | 1 förpackning | 60 kr
  rakblad | 1 förpackning | 120 kr
  raklödder | 1 förpackning | 35 kr
  hudkräm | 1 förpackning | 45 kr
  dagkräm | 1 förpackning | 80 kr
  fotkräm | 1 förpackning | 40 kr
  handkräm | 1 förpackning | 35 kr
  ansiktskräm | 1 förpackning | 80 kr
  solkräm | 1 förpackning | 100 kr
  läppbalsam | 1 st | 30 kr
  cerat | 1 st | 30 kr
  bomull | 1 förpackning | 20 kr
  bomullspads | 1 förpackning | 20 kr
  tops | 1 förpackning | 15 kr
  plåster | 1 förpackning | 35 kr
  hårspray | 1 förpackning | 50 kr
  hårvax | 1 förpackning | 60 kr
  handsprit | 1 förpackning | 35 kr
  alvedon | 1 förpackning | 40 kr
  ipren | 1 förpackning | 50 kr
  värktabletter | 1 förpackning | 40 kr
  nässpray | 1 förpackning | 60 kr
  vitaminer | 1 förpackning | 80 kr
  vitamin | 1 förpackning | 80 kr
  kondomer | 1 förpackning | 90 kr
  diskmedel | 1 förpackning | 25 kr
  maskindiskmedel | 1 förpackning | 70 kr
  disktabletter | 1 förpackning | 70 kr
  diskmaskinstabletter | 1 förpackning | 70 kr
  spolglans | 1 förpackning | 35 kr
  maskinsalt | 1 förpackning | 25 kr
  tvättmedel | 1 förpackning | 60 kr
  sköljmedel | 1 förpackning | 35 kr
  fläckborttagning | 1 förpackning | 50 kr
  såpa | 1 förpackning | 35 kr
  rengöring | 1 förpackning | 30 kr
  rengöringsspray | 1 förpackning | 35 kr
  allrent | 1 förpackning | 30 kr
  fönsterputs | 1 förpackning | 30 kr
  toarent | 1 förpackning | 25 kr
  wc-block | 1 förpackning | 25 kr
  klorin | 1 förpackning | 30 kr
  kalkborttagning | 1 förpackning | 40 kr
  propplösare | 1 förpackning | 50 kr
  disktrasor | 1 förpackning | 25 kr
  disktrasa | 1 förpackning | 25 kr
  diskborste | 1 st | 20 kr
  disksvampar | 1 förpackning | 20 kr
  disksvamp | 1 förpackning | 20 kr
  tvättsvamp | 1 förpackning | 20 kr
  skurborste | 1 st | 35 kr
  handskar | 1 förpackning | 25 kr
  påsar | 1 förpackning | 25 kr
  dammsugarpåsar | 1 förpackning | 80 kr
  sopsäckar | 1 förpackning | 35 kr
  bärkasse | 1 st | 7 kr
  bakplåtspapper | 1 förpackning | 25 kr
  smörpapper | 1 förpackning | 25 kr
  plastfolie | 1 förpackning | 25 kr
  folie | 1 förpackning | 30 kr
  muffinsformar | 1 förpackning | 20 kr
  kaffefilter | 1 förpackning | 20 kr
  engångstallrikar | 1 förpackning | 30 kr
  pappmuggar | 1 förpackning | 25 kr
  sugrör | 1 förpackning | 20 kr
  tändstickor | 1 förpackning | 15 kr
  tändare | 1 st | 20 kr
  tändvätska | 1 förpackning | 40 kr
  grillkol | 1 förpackning | 60 kr
  briketter | 1 förpackning | 60 kr
  ljus | 1 förpackning | 40 kr
  batterier | 1 förpackning | 50 kr
  lampor | 1 förpackning | 50 kr
  tejp | 1 st | 25 kr
  kattmat | 1 förpackning | 60 kr
  kattsand | 1 förpackning | 60 kr
  kattströ | 1 förpackning | 60 kr
  hundmat | 1 förpackning | 100 kr
  hundgodis | 1 förpackning | 30 kr
  kattgodis | 1 förpackning | 25 kr
  fågelmat | 1 förpackning | 40 kr
  blommor | 1 st | 60 kr
  blomjord | 1 förpackning | 50 kr
  presentpapper | 1 förpackning | 30 kr
  tulpaner | 1 st | 50 kr
  snus | 1 st | 50 kr
  cigaretter | 1 st | 80 kr
  tidning | 1 st | 60 kr
`);
