/** The parts of the shop, in the order that the list shows them. */
export const shopGroups = ["produce", "meat", "dairy", "pantry", "other"] as const;
export type ShopGroup = (typeof shopGroups)[number];

/**
 * Every product the app knows. One per line: the name on the list, then other names for exactly the same thing.
 * Never add a name that could mean something else, since the amounts are added together. "Lök" is not always "gul lök", and "1 tsk koriander" is hardly fresh.
 */
const known: Readonly<Record<Exclude<ShopGroup, "other">, string>> = {
  produce: `
    auberginer: aubergine
    avokado: avokador
    bananer: banan
    basilika
    färsk basilika
    broccoli
    champinjoner: champinjon
    färska champinjoner
    citron: citroner
    dill
    färsk dill
    fänkål
    färsk ingefära
    färsk babyspenat: babyspenat
    gräslök
    färsk gräslök
    lök: lökar
    paprika: paprikor
    schalottenlök: schalottenlökar
    sötpotatis: sötpotatisar
    grön paprika: gröna paprikor
    gul lök: gula lökar
    gurka: gurkor
    haricots verts
    koriander
    färsk koriander
    lime: limefrukt, limefrukter
    morötter: morot
    palsternackor: palsternacka
    persilja
    färsk persilja
    potatis: potatisar
    mjölig potatis: mjöliga potatisar
    purjolök: purjolökar
    rotselleri
    röd paprika: röda paprikor
    rödlök: rödlökar, röd lök, röda lökar
    sallad
    salladslök: salladslökar
    selleri
    sockerärtor: sockerärter
    tomater: tomat
    vitkål
    vitlök
    zucchini
    äpplen: äpple`,
  meat: `
    bacon
    blandfärs
    falukorv
    fläskfilé: fläskfiléer
    fläskkarré
    fläskkotletter: fläskkotlett
    grytbitar av nöt: nötgrytbitar
    hel kyckling
    högrev
    kokt skinka
    kycklingfilé: kycklingfiléer
    kycklingklubbor: kycklingklubba
    kycklinglår med ben
    kycklinglårfilé: kycklinglårfiléer
    laxfilé: laxfiléer
    lövbiff: lövbiffar
    nötfärs
    rimmat sidfläsk
    räkor
    torskfilé: torskfiléer`,
  dairy: `
    crème fraiche: creme fraiche, créme fraiche
    filmjölk: fil
    fast tofu
    fetaost
    gräddfil
    halloumi
    keso
    lagrad ost
    matlagningsgrädde
    matyoghurt
    mjölk
    mozzarella
    ost
    parmesan: parmesanost
    smör
    tzatziki
    yoghurt
    ägg: äggula, äggulor`,
  pantry: `
    bakpulver
    balsamvinäger
    barbecuesås
    basmatiris
    bröd
    bulgur
    cashewnötter
    chiliflakes
    curry
    dijonsenap
    fiskfond
    flingsalt
    havssalt
    olja
    peppar
    flingor
    fisksås
    fryst spenat
    frysta blåbär
    frysta gröna ärtor: frysta gröna ärter
    garam masala
    grillspett
    grönsaksfond
    gurkmeja
    hamburgerbröd
    havregryn
    honung: flytande honung
    inlagda rödbetor
    japansk soja
    jasminris
    jordnötssmör
    juice
    kaffe
    kalvfond
    kanel
    kapris
    ketchup
    kidneybönor
    kikärtor: kikärter
    kokosmjölk
    knäckebröd
    krossade tomater
    kryddpeppar
    kryddpepparkorn
    kummin
    kycklingfond
    lagerblad
    lasagneplattor
    majonnäs
    majs
    majsstärkelse
    mald koriander: malen koriander
    müsli
    olivolja: kallpressad olivolja
    paprikapulver
    pasta
    pitabröd
    rapsolja
    ris
    risottoris
    risvinäger
    rårörda lingon
    röd currypasta
    röda linser
    rödvinsvinäger
    saffran
    salsa
    salt
    senap
    sesamfrön
    sesamolja
    sirap
    socker
    soltorkade tomater i olja
    spaghetti: spagetti
    spiskummin
    ströbröd
    svarta bönor
    svarta oliver
    svartpeppar
    te
    tomatpuré
    tonfisk i vatten
    torkad mejram
    torkad oregano
    torkad timjan
    torkade gula ärtor: torkade gula ärter
    torkade vita bönor
    tortillabröd
    vetemjöl
    vitpeppar
    vitvinsvinäger
    äggnudlar
    äppelcidervinäger`,
};

export interface Product {
  /** In lower case, as in the database. */
  readonly name: string;
  readonly group: ShopGroup;
}

const products = new Map(
  shopGroups.flatMap((group) =>
    group === "other" ? [] : known[group].trim().split("\n").flatMap((line) => {
      const names = line.trim().split(/: |, /u);
      return names.map((other) => [other, { name: names[0] ?? other, group }] as const);
    }),
  ),
);

/** Also the other names for the same thing. */
export const namesOfProducts: readonly string[] = [...products.keys()];

/** undefined when the app does not know the product. Then it must not guess what it is. */
export const productFor = (name: string): Product | undefined => products.get(name);
