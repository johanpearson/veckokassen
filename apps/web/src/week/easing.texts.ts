import type { EasedChoice, Easing } from "@veckokassen/domain";
import { tagsTexts } from "../recipes/tags.texts";

const dinnersText = (dinners: number) => `${dinners} ${dinners === 1 ? "middag" : "middagar"}`;
const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const listOf = (texts: readonly string[]) => texts.join(", ").replace(/, ([^,]*)$/u, " och $1");

interface ChoiceTexts {
  readonly name: string;
  /** After "Om ni". */
  readonly ifEased: string;
  readonly button: string;
}

function textsOf(choice: EasedChoice): ChoiceTexts {
  if (choice.kind === "dinners") {
    const to = dinnersText(choice.to);
    return { name: dinnersText(choice.from), ifEased: `planerar ${to}`, button: `Planera ${to}` };
  }
  if (choice.kind === "dislike") return { name: `Gillar inte ${choice.name}`, ifEased: `tillåter ${choice.name}`, button: `Tillåt ${choice.name}` };
  const type = tagsTexts.names[choice.type];
  const free = `${type.toLowerCase()} vara fritt`;
  return { name: `${type} ${choice.isAtLeast ? "minst " : ""}${choice.from} ${choice.from === 1 ? "gång" : "gånger"}`, ifEased: `låter ${free}`, button: `Låt ${free}` };
}

/** Which choice limits the most, and how many recipes fit without it. */
function explanation({ eased, count }: Easing, hasAllergies: boolean): string {
  const texts = eased.map(textsOf);
  const names = listOf(texts.map(({ name }) => `"${name}"`));
  const [choice, how] = eased.length === 1 ? ["valet", "mest"] : ["valen", "tillsammans"];
  // Allergies can limit more, but they are never eased.
  const limits = hasAllergies ? `Bortsett från allergierna begränsar ${choice} ${names} ${how}.` : `${capitalized(choice)} ${names} begränsar ${how}.`;
  const everyWeek = eased.some(({ kind }) => kind === "dislike") ? " Det ni inte gillar gäller alla veckor." : "";
  return `${limits} Om ni ${listOf(texts.map(({ ifEased }) => ifEased))} passar ${count} recept.${everyWeek}`;
}

export const easingTexts = {
  explanation,
  onlyAllergies: "Bortsett från allergierna finns det inget val att lätta på.",
  ease: ([first, ...others]: readonly EasedChoice[]) => (first && others.length === 0 ? textsOf(first).button : "Lätta på de valen"),
};
