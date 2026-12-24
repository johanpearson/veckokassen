import type { Trial, TrialError } from "./try-receptapi";

interface Counts {
  readonly recipes: number;
  readonly total: number;
  readonly unsure: number;
  readonly wrong: number;
}

const errors: Record<TrialError, string> = {
  signedOut: "Vi känner inte igen din inloggning. Logga ut och logga in igen.",
  noHousehold: "Kontot hör inte till något hushåll.",
  noKey: "Nyckeln saknas. Lägg den i Supabase som RECEPTAPI_KEY.",
  failed: "Vi fick inget svar från provet. Vänta en stund innan du försöker igen, det kan ha gjort anrop.",
};

export const trialTexts = {
  title: "Prova ReceptAPI",
  intro: "Provet hämtar högst 20 recept med högst 24 av dagens 100 anrop. Inget sparas. Markera sedan de rader som appen har tolkat fel.",
  start: "Starta provet",
  running: "Hämtar recepten. Det tar upp till en minut.",
  summary: "Resultat",
  copy: "Kopiera texten och skicka den när du har gått igenom recepten. Den försvinner när du lämnar sidan.",
  attribution: "Data från ReceptAPI – receptapi.se",
  errors,
  calls: ({ calls, remaining }: Trial) => `${calls} anrop, ${remaining ?? "okänt antal"} kvar i dag`,
  stopped: ({ status }: NonNullable<Trial["stopped"]>) => (status === null ? "Stoppat utan läsbart svar" : `Stoppat med svar ${status}`),
  noRetry: "ReceptAPI stoppade provet. Kör det inte igen, utan skicka resultatet först.",
  searches: (searches: Trial["searches"]) => `Sökningar: ${searches.map(({ query, total }) => `${query} ${total}`).join(", ")}`,
  rows: ({ recipes, total, unsure, wrong }: Counts) => `${recipes} recept, ${total} rader: ${total - unsure - wrong} säkra, ${unsure} osäkra, ${wrong} felaktiga`,
  sources: (counts: string) => `Källor: ${counts}`,
  tags: (counts: string) => `Taggar: ${counts}`,
};
