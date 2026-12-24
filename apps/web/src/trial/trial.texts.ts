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
  failed: "Vi fick inget svar. Provet kan ändå ha gjort anrop, så kör det inte igen utan säg till först.",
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
  stopped: ({ status }: NonNullable<Trial["stopped"]>, remaining: Trial["remaining"]) => {
    if (status === null) return "Stoppat utan läsbart svar";
    if (status !== 429) return `Stoppat med svar ${status}`;
    // ReceptAPI itself always says how many calls are left.
    return `Stoppat med svar 429, ${remaining === null ? "troligen av robotspärren" : "dagens anrop är slut"}`;
  },
  noRetry: "Provet stoppades. Kör det inte igen, utan skicka resultatet först.",
  searches: (searches: Trial["searches"]) => `Sökningar: ${searches.map(({ query, total }) => `${query} ${total}`).join(", ")}`,
  rows: ({ recipes, total, unsure, wrong }: Counts) => `${recipes} recept, ${total} rader: ${total - unsure - wrong} säkra, ${unsure} osäkra, ${wrong} felaktiga`,
  fields: ({ minutes, servings }: { minutes: number; servings: number }) => `${minutes} med tid, ${servings} med portioner`,
  sources: (counts: string) => `Källor: ${counts}`,
  tags: (counts: string) => `Taggar: ${counts}`,
};
