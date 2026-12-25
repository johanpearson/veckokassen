import type { ReceptApiProblem } from "./receptapi";

const others = "Förslagen kommer från recepten som redan finns i appen.";
const problems: Record<ReceptApiProblem, string> = {
  noKey: `Nyckeln till ReceptAPI saknas, se docs/SETUP.md. ${others}`,
  refused: `ReceptAPI har sagt nej till våra frågor, så vi frågar inte mer. Den som sköter appen kan öppna igen, se docs/SETUP.md. ${others}`,
  busy: `Någon annan hämtar recept från ReceptAPI just nu. ${others}`,
  usedUp: `Dagens hämtningar från ReceptAPI är slut. ${others}`,
  failed: `Det går inte att hämta från ReceptAPI just nu. ${others}`,
};

export const receptApiTexts = {
  /** Their own words. */
  attribution: "Data från ReceptAPI – receptapi.se",
  asking: "Letar nya recept på nätet också. Det tar ungefär tio sekunder.",
  problems,
};
