import { type ChildAge, countedTypes, type Frequency, isAtLeast, type WishedStyle, wishedStyles } from "@veckokassen/domain";
import { nutritionTexts } from "../recipes/nutrition.texts";
import { kronorText } from "../recipes/price.texts";
import { tagsTexts } from "../recipes/tags.texts";
import type { WeekPlan } from "../week/week-plan";
import { hasDearerWeekend } from "../week/weekend";
import { weekNumber, weekTexts } from "../week/week.texts";

const numbers = ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju"];

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const { kalorisnål, proteinrik, fiberrik } = nutritionTexts.traits;
const styles = { snabb: "Snabbt", enkel: "Enkelt", långkok: "Långkok", matlåda: "Bra matlåda", kalorisnål: kalorisnål.name, proteinrik: proteinrik.name, fiberrik: fiberrik.name };

/** "1 vuxen", "2 vuxna". Nothing for 0. */
const counted = ([count, one, more]: readonly [number, string, string]) => (count === 0 ? [] : [`${count} ${count === 1 ? one : more}`]);

const levelIn = ({ priceLevel, budget }: WeekPlan) => ({ budget: `Budget ${kronorText(budget)}`, cheapest: "Så billigt som möjligt", any: "" })[priceLevel];

/** One for each kind of choice. Leaves out what does not matter to the household. */
function summaryRows(plan: WeekPlan): readonly string[] {
  const counts = ([[plan.adults, "vuxen", "vuxna"], [plan.children.length, "barn", "barn"], [plan.dinners, "middag", "middagar"], [plan.lunchboxes, "matlåda", "matlådor"]] as const).flatMap(counted);
  const frequencies = countedTypes.flatMap((type) => (plan[type] === null ? [] : [`${tagsTexts.names[type].toLowerCase()} ${isAtLeast(type, plan) ? "minst " : ""}${plan[type]}`]));
  const wishes = wishesText(wishedStyles.filter((style) => plan[style]));
  const rows = [
    `${counts.join(", ").replace(/, ([^,]*)$/u, " och $1")}`,
    frequencies.length > 0 && `Gånger i veckan: ${frequencies.join(", ")}`,
    wishes.length > 0 && `Gärna ${wishes}`,
    levelIn(plan),
    hasDearerWeekend(plan) && "En rätt på helgen får vara dyrare",
  ];
  return rows.filter((row): row is string => Boolean(row));
}

/** "2 vuxna, 1 barn, 5 middagar och 4 matlådor. Gånger i veckan: fisk 2, vego 2. Gärna snabbt." */
const summary = (plan: WeekPlan) => summaryRows(plan).map((row) => `${row}.`).join(" ");

const list = new Intl.ListFormat("sv-SE");

interface FewerDays {
  readonly plan: WeekPlan;
  /** The same choices for the days that are left. */
  readonly left: WeekPlan;
  readonly firstDay: number;
}

/** "Färre vego, eftersom tre dagar är kvar." Empty when no kind has fewer. */
function fewer({ plan, left, firstDay }: FewerDays): string {
  const types = countedTypes.filter((type) => left[type] !== plan[type]).map((type) => tagsTexts.names[type].toLowerCase());
  const days = 8 - firstDay;
  return types.length === 0 ? "" : `Färre ${list.format(types)}, eftersom ${numbers[days]} ${days === 1 ? "dag" : "dagar"} är kvar.`;
}

/** "snabbt, enkelt" */
const wishesText = (wished: readonly WishedStyle[]) => wished.map((style) => styles[style].toLowerCase()).join(", ");

export const planTexts = {
  home: "Hem",
  title: "Planera veckan",
  week: (week: { readonly name: string }) => `Vecka ${weekNumber(week)}`,
  /** "Fem dagar är kvar, onsdag till söndag." */
  daysLeft: (firstDay: number) => {
    if (firstDay === 1) return "Sju dagar att planera.";
    const days = weekTexts.fullDays.slice(firstDay - 1);
    return days.length === 1 ? "En dag är kvar, söndag." : `${capitalized(numbers[days.length] ?? "")} dagar är kvar, ${days[0]?.toLowerCase()} till söndag.`;
  },
  asUsual: "Som ni brukar",
  notAsUsual: "Veckans val",
  change: "Ändra för veckan",
  done: "Klar",
  onlyThisWeek: "Gäller bara veckan ni planerar.",
  summary,
  summaryRows,
  fewer,
  usual: {
    title: "Standardval",
    family: "Hushåll",
    intro: "Gäller hela hushållet och är ifyllda när ni planerar. Veckor som redan har recept ändras inte.",
  },
  adults: "Vuxna",
  children: "Barn",
  dinners: "Middagar",
  lunchboxes: "Matlådor",
  childAge: (index: number, children: readonly ChildAge[]) => (children.length === 1 ? "Barnets ålder" : `Ålder, barn ${index + 1}`),
  ages: { child_1_3: "1-3 år", child_4_9: "4-9 år", child_10_17: "10-17 år" },
  howOften: "Hur ofta?",
  frequency: (dinners: Frequency) => (dinners === null ? "Fritt" : String(dinners)),
  exact: { name: "exakt", change: "Byt till minst" },
  atLeast: { name: "minst", change: "Byt till exakt" },
  gladly: "Gärna",
  styles,
  /** "Snabbt, enkelt" */
  wishesMet: (met: readonly WishedStyle[]) => capitalized(wishesText(met)),
  noSlowWeekend: "Långkok läggs på helgen, och den här veckan har ingen middag då.",
  price: "Pris",
  priceLevels: { budget: "Budget i kronor", cheapest: "Så billigt som möjligt", any: "Spelar ingen roll" },
  budget: "Budget, kr per vecka",
  dearerWeekend: { title: "Tillåt dyrare rätt på helgen", about: "Gäller rätten på lördag, eller på fredag om ni inte planerar lördag." },
  wrongBudget: "Skriv ett belopp i hela kronor, från 1 till 99 999.",
  loadingPlan: "Hämtar valen.",
  problems: {
    unreachable: "Vi når inte valen. Kontrollera nätet och försök igen.",
    failed: "Valet sparades inte. Kontrollera nätet och försök igen.",
  },
  findRecipes: "Hitta recept",
};
