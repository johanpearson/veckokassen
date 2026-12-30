import type { CountedType } from "@veckokassen/domain";

export type Search = readonly ["ingredient" | "tag" | "q", string];

/** ReceptAPI cannot search for a kind of food, only for wares. The usual one comes first. q is free text, for those that it may not have as an ingredient, since a no closes the source. */
const searches: Readonly<Record<CountedType, readonly [Search, ...Search[]]>> = {
  fisk: [["ingredient", "lax"], ["q", "torsk"], ["q", "sej"], ["q", "räkor"]],
  vego: [["tag", "vegetariskt"]],
  kyckling: [["ingredient", "kyckling"], ["q", "kycklinglår"], ["q", "kycklingfärs"]],
  nöt: [["q", "nötfärs"], ["q", "högrev"], ["q", "entrecote"]],
  fläsk: [["q", "fläskfilé"], ["q", "fläskkarré"], ["q", "fläskkotlett"]],
};

/** Any of them, or all the fish would be salmon, and then the usual one in case it finds too few. chance is from 0 up to 1. */
export function searchesInTurn(type: CountedType, chance: number): readonly Search[] {
  const [usual] = searches[type];
  const any = searches[type][Math.floor(chance * searches[type].length)] ?? usual;
  return any === usual ? [usual] : [any, usual];
}
