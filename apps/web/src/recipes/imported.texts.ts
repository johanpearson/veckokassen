import type { Unit } from "@veckokassen/domain";
import { type IngredientDraft, numberIn } from "./ingredient-draft";
import type { Left } from "./recipe-draft";

const plurals: Partial<Record<Unit, string>> = {
  burk: "burkar",
  förpackning: "förpackningar",
  klyfta: "klyftor",
  kruka: "krukor",
  knippe: "knippen",
  näve: "nävar",
  skiva: "skivor",
  kvist: "kvistar",
  stjälk: "stjälkar",
  bit: "bitar",
  nypa: "nypor",
};

const unitText = ({ amount, unit }: IngredientDraft) => (unit && Number(numberIn(amount)) > 1 && plurals[unit]) || unit;

const understood = (row: IngredientDraft) => [row.amount, unitText(row), row.item].filter(Boolean).join(" ");

const rowsLeft = ({ rows }: Left) => (rows === 1 ? "1 rad" : `${rows} rader`);

export const importedTexts = {
  title: "Stämmer det här?",
  recipeTitle: "Titel",
  minutes: "Tid i minuter",
  servings: "Portioner",
  source: "Källa:",
  ingredients: "Ingredienser",
  understood,
  note: (row: IngredientDraft) => {
    if (row.isSkipped) return "Hoppas över";
    return understood(row).toLowerCase() === row.original.toLowerCase() ? undefined : `På sidan: ${row.original}`;
  },
  item: "Vara",
  amount: "Mängd",
  unit: "Enhet",
  chooseUnit: "Välj",
  missing: {
    item: "Osäker rad. Skriv vara och mängd, eller hoppa över raden.",
    amount: "Mängd saknas. Skriv till exempel 4 och välj dl, eller hoppa över raden.",
    badAmount: "Skriv mängden som ett tal, till exempel 2,5.",
    unit: "Välj enhet.",
  },
  change: "Ändra",
  skip: "Hoppa över",
  include: "Ta med",
  left: (left: Left) => {
    const parts = [left.title && "titel", left.minutes && "tid", left.servings && "portioner", left.rows > 0 && rowsLeft(left), left.everyRowSkipped && "minst en ingrediens"];
    return `Kvar innan du kan spara: ${parts.filter(Boolean).join(", ")}.`;
  },
  save: "Spara i Våra recept",
  saving: "Sparar",
  notSaved: "Receptet sparades inte. Kontrollera nätet och försök igen.",
  back: "Hämta ett annat recept",
};
