/** The 14 that food labels in the EU must name, with crustaceans and molluscs together as "skaldjur". The database has the same words, see supabase/tests/allergies.test.ts. */
export const allergies = ["jordnötter", "nötter", "mjölk", "ägg", "gluten", "fisk", "skaldjur", "soja", "sesam", "selleri", "senap", "lupin", "sulfit"] as const;
export type Allergy = (typeof allergies)[number];

/**
 * A proposal that Claude wrote. Johan must approve the lists in this file before they are merged, see issue 54, and every later change to them.
 * A question mark: some kinds have it in them, so the app counts it as there but says that it is not certain.
 * Every form is written out, since a ware that is missing here counts as having everything in it. That is safe, a wrong ware is not.
 */
export const waresWith: Readonly<Record<Allergy, string>> = {
  jordnötter: `
    jordnötter, jordnöt, jordnötssmör, jordnötsolja, jordnötssås, satay, sataysås, nötter?, blandade nötter?`,
  nötter: `
    nötter, blandade nötter, mandel, mandlar, mandelmjöl, mandelspån, mandelmassa, mandelsmör, mandelmjölk, mandeldryck, hasselnötter, hasselnöt,
    valnötter, valnöt, valnötskärnor, valnötsolja, cashewnötter, cashewnöt, cashew, pekannötter, pekannöt, pistagenötter, pistaschnötter, pistage,
    paranötter, macadamianötter, pinjenötter, nougat, nutella, marsipan, pesto, grön pesto, röd pesto,
    halva?`,
  mjölk: `
    mjölk, standardmjölk, mellanmjölk, lättmjölk, kärnmjölk, mjölkpulver, grädde, vispgrädde, matlagningsgrädde, matgrädde, kaffegrädde, gräddfil,
    creme fraiche, smetana, fil, filmjölk, kefir, yoghurt, matyoghurt, matlagningsyoghurt, kvarg, keso, cottage cheese, smör, smörolja, ghee, bregott,
    margarin?, ost, hårdost, färskost, philadelphiaost, philadelphia, mascarpone, ricotta, brie, burrata, cheddar, cheddarost, feta, fetaost, salladsost,
    getost, gorgonzola, grillost, gruyere, gruyereost, halloumi, haloumi, herrgårdsost, lagrad ost, manchego, mozzarella, mozzarellaost, paneer,
    parmesan, parmesanost, pecorino, prästost, roquefort, västerbottenost, västerbottensost, ädelost, tzatziki, potatismos, bearnaisesås,
    hollandaisesås, gräddsås, pesto, grön pesto, röd pesto, ljus choklad, vit choklad, glass, vaniljglass, nutella, pepparrotsvisp`,
  ägg: `
    ägg, äggula, äggulor, äggvita, äggvitor, hönsägg, vaktelägg, äggnudlar, majonnäs, aioli, remouladsås, bearnaisesås, hollandaisesås, coleslaw,
    maräng, färsk pasta, tagliatelle?, tortellini, ravioli, pasta?, lasagneplattor?, lasagneplatta?, nudlar?, ramennudlar?, udonnudlar?, wokpasta?,
    quorn, quornfärs, quornfilé, quornbitar,
    ost?, hårdost?, lagrad ost?, manchego?, pecorino?, marsipan?, mandelmassa?, färsk spaghetti?, färsk linguine?, färsk tagliatelle`,
  gluten: `
    vete, vetemjöl, vetemjöl special, veteprotein, vetekli, dinkel, dinkelmjöl, durumvete, grahamsmjöl, råg, rågmjöl, rågsikt, korn, kornmjöl,
    mannagryn, mjöl, matvete, bulgur, couscous, seitan, havre, havregryn, havremjöl, havredryck, havremjölk, havregrädde, müsli, cornflakes, pasta,
    färsk pasta, bönpasta?, fullkornspasta, spaghetti, spagetti, penne, fusilli, rigatoni, tagliatelle, linguine, makaroner, farfalle, gemelli,
    wokpasta, lasagneplattor, lasagneplatta, pastavatten, tortellini, ravioli, gnocchi, nudlar, äggnudlar, ramennudlar, udonnudlar, bröd, vitt bröd, formbröd,
    rostbröd, surdegsbröd, surdegsbaguette, baguette, bagett, ciabatta, focaccia, levain, briochebröd, hamburgerbröd, korvbröd, burgarbröd,
    pitabröd, naanbröd, naan, tortillabröd, tunnbröd, knäckebröd, krutonger, ströbröd, panko, pankoströbröd, filodeg, smördeg, pajdeg, pizzadeg,
    soja, sojasås, japansk soja, kinesisk soja, teriyakisås, hoisinsås, öl, bakpulver?, miso?, vit miso?, misopasta?`,
  fisk: `
    fisk, fiskfilé, fiskfiléer, fiskpinnar, fiskbullar, fiskfärs, fiskfond, fiskbuljong, fiskbuljongtärning, fisksås, tonfisk, tonfisk i vatten,
    tonfisk i olja, sardeller, sardellfiléer, sardiner, ansjovis, ansjovisfiléer, kaviar, löjrom, stenbitsrom, gravlax, hälleflundra, böckling,
    worcestersås, worcestershiresås, worcestershire, dashi, surimi, crabsticks`,
  skaldjur: `
    skaldjur, skaldjursfond, hummerfond, räkor, räka, räksallad, scampi, jätteräkor, tigerräkor, kräftor, kräfta, kräftstjärtar, havskräftor, krabba,
    krabbkött, hummer, languster, musslor, blåmusslor, hjärtmusslor, vongole, pilgrimsmusslor, ostron, ostronsås, bläckfisk, bläckfiskringar,
    calamari, surimi, crabsticks, röd currypasta, nori?, kombu?`,
  soja: `
    soja, sojasås, japansk soja, kinesisk soja, sojabönor, edamamebönor, sojafärs, sojaprotein, sojamjölk, sojadryck, sojagrädde, tofu, fast tofu,
    silkestofu, tempeh, miso, vit miso, misopasta, teriyakisås, hoisinsås, gochujang, margarin?, nutella,
    bönpasta?, seitan?, bönor?, groddar?`,
  sesam: `
    sesamfrön, sesamfrö, sesam, sesamolja, sesampasta, tahini, hummus, zaatar, hoisinsås, halva, frön?`,
  selleri: `
    selleri, rotselleri, bladselleri, blekselleri, stjälkselleri, selleristjälkar, sellerisalt, soppgrönsaker, grönsaker?, wokgrönsaker?, örtsalt?,
    örtkryddor?`,
  senap: `
    senap, dijonsenap, grovkornig senap, skånsk senap, sötstark senap, senapsfrön, senapspulver, majonnäs, remouladsås,
    ättiksgurka?, saltgurka?`,
  lupin: `
    lupin, lupinmjöl, lupinfrön, lupinprotein`,
  sulfit: `
    vin, vitt vin, rött vin, vitvin, rödvin, portvin, madeira, sherry, cider, äppelcider?, öl?, vitvinsvinäger, rödvinsvinäger, balsamvinäger,
    vit balsamvinäger, sherryvinäger, äppelcidervinäger?, risvinäger?, vinäger?, dijonsenap?, torkade aprikoser, aprikoser?, russin?, katrinplommon?,
    dadlar?, fikon?, torkad frukt, kokosmjölk?, kokosgrädde?, kokosflingor?, limejuice?, citronjuice?, soltorkade tomater?,
    soltorkade tomater i olja?, syltlök?, räkor?, räka?, scampi?, jätteräkor?, tigerräkor?, kräftor?, kräftstjärtar?, hummer?, sylt?, fläderblomssaft?, calvados?, cognac?, mirin?, sake?,
    torkad?, torkat?, torkade?, konjak?, skaldjur?, havskräftor?, krabba?, krabbkött?, languster?, citronsaft?, limesaft?, lingonsylt?,
    vinbärsgelé?, svartvinbärsgelé?, rönnbärsgelé?, äppelmos?, senap?, grovkornig senap?, skånsk senap?, sötstark senap?, riven pepparrot?,
    surkål?, ättiksgurka?, saltgurka?, gelatinblad?`,
};

/** Made of many things, so they may have anything in them. What they always have is also in the lists above. */
export const mixedWares = `
  fond, kalvfond, kycklingfond, grönsaksfond, fiskfond, oxfond, viltfond, svampfond, hummerfond, skaldjursfond, buljong, köttbuljong,
  kycklingbuljong, hönsbuljong, grönsaksbuljong, svampbuljong, fiskbuljong, buljong på grönsaker, buljongtärning, buljongtärningar,
  köttbuljongtärning, köttbuljongtärningar, kycklingbuljongtärning, kycklingbuljongtärningar, hönsbuljongtärning, hönsbuljongtärningar,
  grönsaksbuljongtärning, grönsaksbuljongtärningar, fiskbuljongtärning,
  korv, falukorv, varmkorv, prinskorv, grillkorv, chorizo, salsiccia, isterband, salami, pastrami, bacon, baconskivor, bacontärningar, pancetta,
  skinka, kokt skinka, rökt skinka, julskinka, kassler, serranoskinka, leverpastej, köttbullar, hamburgare, kebab, kebabkött, fiskpinnar,
  fiskbullar, surimi, crabsticks, vegofärs, sojafärs, quorn, quornfärs, quornfilé, quornbitar,
  rökt kyckling, grillad kyckling, färdiggrillad kyckling, rökt kalkon, fiskfärs, dashi,
  bröd, vitt bröd, formbröd, rostbröd, surdegsbröd, surdegsbaguette, baguette, bagett, ciabatta, focaccia, levain, briochebröd, hamburgerbröd,
  korvbröd, burgarbröd, pitabröd, naanbröd, naan, tortillabröd, tortilla, tortillas, majstortilla, majstortillas, tunnbröd, knäckebröd, krutonger,
  ströbröd, panko, pankoströbröd, filodeg, smördeg, pajdeg, pizzadeg, tacoskal, tortillachips, nachos, nachochips, chips, rostad lök, lök rostad, rostad gul lök, gul lök rostad, rostad rödlök, rostad schalottenlök, klyftpotatis, müsli, granola,
  sås, dressing, marinad, röra, majonnäs, aioli, remouladsås, bearnaisesås, hollandaisesås, gräddsås, coleslaw, barbecuesås, ketchup, tomatketchup,
  tomatsås, pastasås, pizzasås, tacosås, salsa, chilisås, sweet chilisås, sriracha, sambal oelek, harissa, ajvar, ajvar relish, chutney,
  mango chutney, piri piri, chipotlepasta, currypasta, röd currypasta, grön currypasta, hoisinsås, teriyakisås, ostronsås, worcestersås,
  worcestershiresås, worcestershire, satay, sataysås, jordnötssås, gochujang, pesto, grön pesto, röd pesto, hummus, tzatziki, räksallad, pepparrotsvisp,
  kryddmix, kryddor, grillkrydda, tacokrydda, tacokryddmix, taco kryddmix, italiensk kryddmix, ras el hanout, zaatar, curry, garam masala,
  choklad, mörk choklad, ljus choklad, vit choklad, nougat, nutella, glass, vaniljglass, tortellini, ravioli, gnocchi, potatismos`;

/** Have none of them, as far as Claude knows. Traces from the factory are not counted. */
export const plainFoods = `
  vatten, salt, havssalt, flingsalt, peppar, svartpeppar, vitpeppar, rosepeppar, kryddpeppar, kryddpepparkorn, svartpepparkorn, vitpepparkorn,
  cayennepeppar, kajennpeppar, olja, matolja, rapsolja, olivolja, solrosolja, kokosolja, socker, strösocker, farinsocker, råsocker,
  muscovadosocker, vaniljsocker, florsocker, honung, sirap, agavesirap, lönnsirap, ättika, jäst, maizena, majsstärkelse, potatismjöl,
  grillspett,
  aubergine, auberginer, äggplanta, äggplantor, avokado, avokador, babyplommontomater, bambuskott, blomkål, blomkålshuvud, broccoli, brysselkål,
  butternutpumpa, butternutsquash, böngroddar, champinjon, champinjoner, skogschampinjoner, kantareller, trattkantareller, karljohansvamp,
  portabellosvampar, ostronskivling, shiitake, svamp, endive, fänkål, grönkål, gurka, gurkor, slanggurka,
  haricots verts, gröna bönor, ingefära, jordärtskocka, jordärtskockor, kronärtskocka, kronärtskockor, kål, vitkål, vitkålshuvud, rödkål,
  spetskål, savojkål, svartkål, kålrot, kålrötter, mangold, majs, majskorn, majskolvar, morot, morötter, okra, palsternacka,
  palsternackor, paprika, paprikor, pepparrot, potatis, potatisar, småpotatis, färskpotatis, bakpotatis, delikatesspotatis, pumpa,
  rucola, ruccola, rädisa, rädisor, rättika, rödbeta, rödbetor, inlagda rödbetor, sallad, grönsallad, isbergssallad, romansallad, krispsallad,
  kruksallad, mixsallad, salladsmix, salladshuvud, sockerärt, sockerärtor, sockerärter, sparris, spenat, babyspenat, bladspenat, minutspenat,
  squash, zucchini, sötpotatis, sötpotatisar, tomat, tomater, körsbärstomater, kvisttomater, plommontomater, cocktailtomater, tomatpure,
  tomatpassata, vattenkastanjer, kapris, oliver, kalamataoliver, lök, lökar, rödlök, rödlökar, purjolök, purjolökar, purjo, salladslök,
  salladslökar, schalottenlök, schalottenlökar, scharlottenlök, bananschalottenlök, bananschalottenlökar, steklök, steklökar, pärllök, pärllökar,
  vitlök, vitlöksklyfta, vitlöksklyftor, gräslök, ramslök, lökpulver, vitlökspulver, vitlökssalt,
  ärtor, ärter, kidneybönor, borlottibönor, cannellinibönor, smörbönor, kikärtor, kikärter, kikärtsspad, kikärtsmjöl, linser, belugalinser,
  basilika, basilikablad, bockhornsklöver, chili, chilifrukt, chilifrukter, chilipeppar, chiliflakes, chiliflingor, chilipulver, chipotle,
  jalapeno, tabasco, citrongräs, curryblad, dill, dillkronor, dillkvistar, dragon, enbär, fänkålsfrön, gurkmeja, herbes de provence,
  ört de provence, örter, kanel, kanelstång, kanelstänger, kardemumma, koriander, korianderfrön, kummin, spiskummin, körvel, lagerblad,
  libbsticka, limeblad, mejram, muskot, muskotnöt, mynta, nejlika, nejlikor, oregano, paprikapulver, persilja, bladpersilja, kruspersilja,
  rosmarin, saffran, salvia, stjärnanis, sumak, timjan,
  ananas, apelsin, apelsiner, apelsinjuice, banan, bananer, blåbär, citron, citroner, citronklyftor, granatäpple, hallon, jordgubbar,
  lime, limefrukt, limefrukter, limeklyftor, lingon, mango, melon, vattenmelon, nektariner, persikor, plommon, päron,
  sharonfrukt, tranbär, vinbär, frukt, äpple, äpplen, äppeljuice,
  ris, jasminris, basmatiris, arborioris, risottoris, långkornsris, sushiris, fullkornsris, rismjöl, rispapper, risnudlar, glasnudlar, quinoa,
  hirs, bovete, bovetemjöl, polenta, majsmjöl, chiafrön, linfrön, pumpafrön, solrosfrön, vallmofrön,
  kött, högrev, lövbiff, lövbiffar, ryggbiff, ryggbiffar, flankstek, rostbiff, entrecote, fransyska, grytbitar, grytkött, grytbitar av nöt,
  grytbitar av högrev, grytbitar av nötkött, grytbitar av fläsk, grytbitar av fläskkött, oxsvans, märgpipa, märgpipor, karre, revbensspjäll,
  blandfärs, köttfärs, fläsk, sidfläsk, stekfläsk, parmaskinka, prosciutto, kyckling, hel kyckling, kycklinglår, kycklingben, kycklingklubba,
  kycklingklubbor, kycklingvingar, kycklinglårfilé, kycklinglårfiléer, kycklingbröst, kycklingbröstfilé, kycklingbröstfiléer,
  kycklinginnerfilé, kycklinginnerfiléer, kalkon, kalkonfilé, kalkonfärs,
  utan kärnor, torkad basilika, torkad dill, torkad dragon, torkad mejram, torkad mynta, torkad oregano, torkad persilja, torkad rosmarin,
  torkad salvia, torkad timjan, torkad chili, torkade chilifrukter, torkade örter, torkade lagerblad, torkad svamp, torkade kantareller`;
