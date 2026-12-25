/**
 * The part of the ware list that goes bad within about a week once the package is opened or the ware is cut, so the planner tries to use up the rest.
 * One per line: the name that it has in products.ts, then the name in the definite form for "Använder resten av ...".
 * Rice, spices, root vegetables, onions, hard cheese, eggs and cans are left out on purpose.
 */
const list = `
  auberginer: auberginen
  avokado: avokadon
  basilika: basilikan
  färsk basilika: basilikan
  broccoli: broccolin
  champinjoner: champinjonerna
  färska champinjoner: champinjonerna
  citron: citronen
  dill: dillen
  färsk dill: dillen
  fänkål: fänkålen
  färsk babyspenat: babyspenaten
  gräslök: gräslöken
  färsk gräslök: gräslöken
  paprika: paprikan
  grön paprika: den gröna paprikan
  gurka: gurkan
  haricots verts: haricots verts
  koriander: koriandern
  färsk koriander: koriandern
  lime: limen
  persilja: persiljan
  färsk persilja: persiljan
  purjolök: purjolöken
  röd paprika: den röda paprikan
  sallad: salladen
  salladslök: salladslöken
  selleri: sellerin
  sockerärtor: sockerärtorna
  tomater: tomaterna
  vitkål: vitkålen
  zucchini: zucchinin
  bacon: baconet
  blandfärs: blandfärsen
  falukorv: falukorven
  fläskfilé: fläskfilén
  fläskkarré: fläskkarrén
  fläskkotletter: fläskkotletterna
  grytbitar av nöt: grytbitarna
  hel kyckling: kycklingen
  högrev: högreven
  kokt skinka: skinkan
  kycklingfilé: kycklingfilén
  kycklingklubbor: kycklingklubborna
  kycklinglår med ben: kycklinglåren
  kycklinglårfilé: kycklinglårfilén
  laxfilé: laxfilén
  lövbiff: lövbiffen
  nötfärs: nötfärsen
  rimmat sidfläsk: sidfläsket
  räkor: räkorna
  torskfilé: torskfilén
  crème fraiche: crème fraichen
  fast tofu: tofun
  fetaost: fetaosten
  gräddfil: gräddfilen
  halloumi: halloumin
  keso: keson
  matlagningsgrädde: matlagningsgrädden
  matyoghurt: matyoghurten
  mjölk: mjölken
  mozzarella: mozzarellan
  tzatziki: tzatzikin
  bröd: brödet
  hamburgerbröd: hamburgerbröden
  pitabröd: pitabröden
  tortillabröd: tortillabröden`;

/** From the name to its definite form. */
export const freshWares: ReadonlyMap<string, string> = new Map(
  list.trim().split("\n").map((line) => {
    const [name = "", definite = name] = line.trim().split(": ");
    return [name, definite];
  }),
);
