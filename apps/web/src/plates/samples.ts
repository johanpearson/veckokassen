/** Made-up recipes for the ten plates in the design, plus one with a food we have no drawing for. Grams per ingredient. */
export const samples: Record<string, Record<string, number>> = {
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
  "Recept med okända råvaror": { Drakfrukt: 400, Quinoa: 300, Persilja: 20 },
};
