import type { Exclusion, Exclusions } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { weekNumber } from "../week/week.texts";

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** "jordnötter, mjölk eller ägg" */
const oneOf = (names: readonly string[]) => names.join(", ").replace(/, ([^,]*)$/u, " eller $1");

export const exclusionsTexts = {
  title: "Allergier och ogillat",
  /** "Jordnötter, koriander" */
  summary: ({ allergies, dislikes }: Exclusions) => capitalized([...new Set([...allergies, ...dislikes])].join(", ")) || "Inget uteslutet",
  loading: "Hämtar det ni har uteslutit.",
  allergies: "Allergier",
  allergiesHint: "Döljer även recept där vi inte vet säkert, till exempel med fond, korv eller bröd.",
  name: capitalized,
  read: "Appen kan ha tolkat något fel. Läs alltid originalreceptet och förpackningen.",
  dislikes: "Gillar inte",
  dislikesHint: "Döljer recept som nämner varan. Lök döljer gul lök, men skriv rödlök och vitlök för sig. Välj ovan om någon är allergisk.",
  example: "t.ex. koriander",
  add: "Lägg till",
  remove: (name: string) => `Ta bort ${name}`,
  problems: {
    unreachable: "Vi når inte det ni har uteslutit. Kontrollera nätet och försök igen.",
    failed: "Valet sparades inte. Kontrollera nätet och försök igen.",
  },
  notChecked: "Vi kunde inte kontrollera recepten i veckan mot det ni har uteslutit. Kontrollera nätet och försök igen.",
  week: (week: { readonly name: string }) => `Vecka ${weekNumber(week)}: `,
  reason: ({ title }: Pick<SavedRecipe, "title">, { reason, name }: Exclusion) => `${title} ${reason === "unsure" ? "kan innehålla" : "innehåller"} ${name}.`,
  row: ({ original }: Exclusion) => (original === undefined ? "Enligt ReceptAPI, vars uppgift är automatisk och kan vara fel." : `I receptet: ${original}`),
  /** On the recipe's own page. */
  why: (recipe: Pick<SavedRecipe, "title">, exclusion: Exclusion, isChosen: boolean) =>
    `${isChosen ? "" : "Går inte att lägga i veckan. "}${exclusionsTexts.reason(recipe, exclusion)} ${exclusionsTexts.row(exclusion)}`,
  change: "Byt",
  changeLabel: ({ title }: Pick<SavedRecipe, "title">) => `Byt ut ${title}`,
  removeFromWeek: "Ta bort",
  unsure: (count: number, { allergies }: Exclusions) => `${count} recept är ${count === 1 ? "dolt" : "dolda"}, eftersom appen inte kan avgöra om ${count === 1 ? "det" : "de"} innehåller ${oneOf(allergies)}.`,
};
