/** Made-up recipes: the ten plates in the design, one of each kind of dish, and one with foods we have no drawing for. Grams per ingredient. */
const gramsByRecipe: Record<string, Record<string, number>> = {
  "Ugnslax med dill och potatis": { Laxfilé: 600, Potatis: 800, "Crème fraiche": 200, Dill: 20, Citron: 100, "Gul lök": 150 },
  "Kycklinggryta med kokos": { Kycklingfilé: 600, Ris: 300, Kokosmjölk: 400, "Röd chili": 15, Koriander: 20 },
  Linsbolognese: { Spaghetti: 400, "Röda linser": 300, "Krossade tomater": 400, "Gul lök": 150, Basilika: 20 },
  "Torsk med äggsås": { Torskfilé: 600, Potatis: 800, Ägg: 240, Mjölk: 300, Persilja: 20 },
  Högrevschili: { Högrev: 800, Kidneybönor: 460, "Krossade tomater": 800, Gräddfil: 100, Salladslök: 30 },
  "Fläskfilé med rotfrukter": { Fläskfilé: 600, Morötter: 500, Palsternacka: 300, Olivolja: 30, Persilja: 20 },
  "Pasta med ärtor och citron": { Pasta: 400, "Gröna ärtor": 300, Citron: 100, Basilika: 20 },
  "Kycklingfajitas i ugn": { Kycklingfilé: 600, Paprika: 450, "Gul lök": 150, Koriander: 20 },
  "Halloumi med kikärter": { Halloumi: 400, Kikärter: 460, Tomater: 250, Basilika: 20 },
  "Mormors köttbullar": { Blandfärs: 500, Potatismos: 800, Lingon: 150, Persilja: 10 },
  Kålpudding: { Vitkål: 1000, Blandfärs: 500, Potatis: 800, Lingon: 50 },
  "Spenatsoppa med ägg": { "Fryst spenat": 500, Ägg: 240, Mjölk: 500 },
  "Boeuf bourguignon med potatismos": { Högrev: 1000, Potatis: 1000, Champinjoner: 250, Morötter: 200, "Rött vin": 400, Persilja: 20 },
  Lasagne: { Nötfärs: 500, "Krossade tomater": 800, Mjölk: 700 },
  "Spenat- och fetaostpaj": { "Fryst spenat": 300, Fetaost: 200, Ägg: 180 },
  "Tacobowl med sötpotatis": { Nötfärs: 500, Sötpotatis: 500, Avokado: 200, Körsbärstomater: 250, Gräddfil: 200, Koriander: 20 },
  "Tacos med nötfärs": { Nötfärs: 600, Majs: 200, Tomater: 300, Tortillabröd: 400, Gräddfil: 200 },
  "Pannkakor med blåbär": { Vetemjöl: 300, Mjölk: 600, Ägg: 240, Blåbär: 300 },
  "Räkwok med nudlar": { Äggnudlar: 250, Räkor: 400, Broccoli: 300, "Röd paprika": 150, Lime: 100 },
  "Hamburgare med klyftpotatis": { Hamburgerbröd: 400, Nötfärs: 600, Potatis: 1000, Tomater: 200 },
  "Recept med okända råvaror": { Drakfrukt: 400, Kronärtskocka: 300, Persilja: 20 },
};

export const samples = Object.entries(gramsByRecipe).map(([title, grams]) => ({
  title,
  ingredients: Object.entries(grams).map(([name, amount]) => ({ name, grams: amount })),
}));
