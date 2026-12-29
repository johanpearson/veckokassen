export const styleguideTexts = {
  title: "Nya utseendet",
  intro: "Grunden för appens nya utseende. Allt här är påhittat, och resten av appen ser ut som förut.",
  colors: "Färger",
  type: "Typografi",
  sizes: "Mått",
  motion: "Rörelse",
  glass: "Glas över tallrikar",
  space: (pixels: number) => `Avstånd ${pixels} px`,
  motionIntro: "Tryck på en rad så flyttar sig tallriken. Är minskad rörelse påslagen i mobilen byter den plats direkt.",
  springs: { short: "Kort, 200 ms", long: "Lång, 380 ms" },
  glassIntro: "Skrolla. Fältet ska ligga kvar, vara lätt att läsa och följa med utan att hacka.",
  glassTitle: "Torsdag: Ugnslax med dill och potatis",
  glassSupport: "35 minuter, 4 portioner, ca 30 kr/portion",
};

/** The class says how each one looks, see styleguide.css. */
export const colorRows = [
  { look: "bg", name: "Bakgrund", use: "Varmvit, under allt annat" },
  { look: "ink", name: "Text", use: "Rubriker och rader" },
  { look: "muted", name: "Stödtext", use: "Tid, portioner och källa" },
  { look: "pine", name: "Tallgrön", use: "Knappar och aktivt val" },
  { look: "control", name: "Ram", use: "Fält och kryssrutor" },
  { look: "sage", name: "Salvia", use: "Ni sparar 42 kr" },
  { look: "terracotta", name: "Terrakotta", use: "Extrapris och varningar" },
  { look: "ochre", name: "Ockra", use: "Uppskattat pris, ca 24 kr" },
  { look: "mist", name: "Dimblå", use: "Priserna hämtades i morse" },
];

export const typeRows = [
  { look: "total", sample: "1 248 kr", role: "Summa, 44/44" },
  { look: "title", sample: "Veckans middagar", role: "Sidrubrik, 30/32" },
  { look: "section", sample: "Frukt och grönt", role: "Sektion, 19/24" },
  { look: "body", sample: "Körsbärstomater, 250 g", role: "Rad, 16/22" },
  { look: "support", sample: "Räcker till två recept", role: "Stödtext, 13/18" },
];

export const radiusRows = [
  { look: "field", name: "Fält, 12 px" },
  { look: "card", name: "Kort, 20 px" },
  { look: "sheet", name: "Ark, 28 px" },
  { look: "round", name: "Docka och chips, helt runda" },
];
