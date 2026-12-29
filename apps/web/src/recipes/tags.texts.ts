import { isFoodType, isQuick, type RecipeTag } from "@veckokassen/domain";

const names: Readonly<Record<RecipeTag, string>> = {
  fisk: "Fisk",
  vego: "Vego",
  kyckling: "Kyckling",
  nöt: "Nöt",
  fläsk: "Fläsk",
  annat: "Annat",
  enkel: "Enkelt",
  matlåda: "Bra matlåda",
  långkok: "Långkok",
};

const inText = (tag: RecipeTag) => (tag === "annat" ? "annan mattyp" : names[tag].toLowerCase());

/** "Fisk, snabbt, enkelt" */
function summary({ tags, minutes }: { readonly tags: readonly RecipeTag[]; readonly minutes: number }): string {
  const types = tags.filter(isFoodType).map(inText).join(", ") || "osäker mattyp";
  const styles = tags.filter((tag) => !isFoodType(tag)).map(inText);
  const text = [types, ...(isQuick({ minutes }) ? ["snabbt"] : []), ...styles].join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const tagsTexts = {
  summary,
  names,
  title: "Mattyp och stil",
  foodTypes: "Mattyp",
  styles: "Stil",
  suggested: "Vårt förslag utifrån ingredienserna. Ändra om det inte stämmer.",
  missing: "Mattypen är osäker. Välj minst en.",
  change: "Ändra",
  /** Read aloud without the text beside it. */
  changeLabel: "Ändra mattyp och stil",
  choose: "Välj mattyp",
  save: "Spara mattyp och stil",
  cancel: "Avbryt",
  saving: "Sparar.",
  failed: "Valet sparades inte. Kontrollera nätet och försök igen.",
};
