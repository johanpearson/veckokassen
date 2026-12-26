import type { ChildAge, Frequency } from "@veckokassen/domain";
import type { WeekPlan } from "../week/week-plan";
import { weekNumber, weekTexts } from "../week/week.texts";

const numbers = ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju"];

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const planTexts = {
  home: "Hem",
  /** On two lines, as in the design. */
  title: (week: { readonly name: string }, plan?: Pick<WeekPlan, "dinners">) => {
    const number = `Vecka ${weekNumber(week)}`;
    return plan ? `${number},\n${numbers[plan.dinners]} ${plan.dinners === 1 ? "middag" : "middagar"}` : number;
  },
  /** "Fem dagar är kvar, onsdag till söndag." */
  daysLeft: (firstDay: number) => {
    if (firstDay === 1) return "Sju dagar att planera.";
    const days = weekTexts.fullDays.slice(firstDay - 1);
    return days.length === 1 ? "En dag är kvar, söndag." : `${capitalized(numbers[days.length] ?? "")} dagar är kvar, ${days[0]?.toLowerCase()} till söndag.`;
  },
  isFilledIn: "Förra veckans val är ifyllda.",
  adults: "Vuxna",
  children: "Barn",
  dinners: "Middagar",
  lunchboxes: "Matlådor",
  childAge: (index: number, children: readonly ChildAge[]) => (children.length === 1 ? "Barnets ålder" : `Ålder, barn ${index + 1}`),
  ages: { child_1_3: "1-3 år", child_4_9: "4-9 år", child_10_17: "10-17 år" },
  howOften: "Hur ofta?",
  frequency: (dinners: Frequency) => (dinners === null ? "Fritt" : String(dinners)),
  gladly: "Gärna",
  styles: { snabb: "Snabbt", enkel: "Enkelt", långkok: "Långkok", matlåda: "Bra matlåda" },
  price: "Pris",
  priceLevels: { budget: "Budget i kronor", cheapest: "Så billigt som möjligt", any: "Spelar ingen roll" },
  budget: "Budget, kr per vecka",
  wrongBudget: "Skriv ett belopp i hela kronor, från 1 till 99 999.",
  loadingPlan: "Hämtar valen.",
  problems: {
    unreachable: "Vi når inte valen. Kontrollera nätet och försök igen.",
    failed: "Valet sparades inte. Kontrollera nätet och försök igen.",
  },
  findRecipes: "Hitta recept",
};
