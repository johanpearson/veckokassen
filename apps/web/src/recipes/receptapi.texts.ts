import type { ReceptApiProblem } from "./receptapi";

const others = "Förslagen kommer från recepten som redan finns i appen.";
const problems: Record<ReceptApiProblem, string> = {
  noKey: `Nyckeln till ReceptAPI saknas, se docs/SETUP.md. ${others}`,
  refused: `ReceptAPI har sagt nej till våra frågor, så vi frågar inte mer. Den som sköter appen kan öppna igen, se docs/SETUP.md. ${others}`,
  busy: `Någon annan hämtar recept från ReceptAPI just nu. ${others}`,
  usedUp: `Dagens hämtningar från ReceptAPI är slut. ${others}`,
  nothing: `Inget av recepten som vi hämtade från ReceptAPI gick att använda. ${others}`,
  failed: `Det går inte att hämta från ReceptAPI just nu. ${others}`,
};

/** "28 december" */
const day = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long" });

export const receptApiTexts = {
  /** Their own words. */
  attribution: "Data från ReceptAPI – receptapi.se",
  asking: "Letar nya recept på nätet också. Det tar ungefär tio sekunder.",
  problems,
  removed: ({ title }: { readonly title: string }) => `${title} finns inte längre. Receptet kom från ReceptAPI och är borttaget.`,
  removalsCheck: (checkedAt: string | null) =>
    `${checkedAt ? `Vi kontrollerade senast ${day.format(new Date(checkedAt))}` : "Vi har inte kontrollerat än"} om ReceptAPI har tagit bort några recept.`,
  removalsLate: "Det ska ske varje vecka. Den som sköter appen kan rätta det, se docs/SETUP.md.",
};
