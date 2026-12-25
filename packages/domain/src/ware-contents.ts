import type { FoodType } from "./food-types.ts";
import { words } from "./ingredient-words.ts";
import { isPlain, type Ware } from "./plain-wares.ts";

/** What a ware says about the recipe. "plain" is vegetarian, and "stock" has some animal in it without being what you eat. */
export type Contents = "unknown" | "plain" | "stock" | readonly Exclude<FoodType, "vego">[];

const wholeName = (names: string) => new RegExp(`^(?:${names})$`, "u");
const cuts = "(?:filé(?:er|n)?|färs|bit(?:ar)?|kött|stek|grytbit(?:ar)?|kotlett(?:er)?|rygg(?:ar)?|sid[ao]|skav|bog|lägg|bringa|karré|kind(?:er)?|skiv(?:a|or)|strimlor|schnitzel|schnitzlar)";

const animals: readonly (readonly [RegExp, Exclude<Contents, string>])[] = [
  [wholeName(`(?:lax|torsk|sej|kolja|fisk|röding|regnbåge|öring|makrill|strömming|sill|rödspätta|spätta|gös|abborre|hoki|kummel|tonfisk|böckling)(?:(?:s?${cuts}){1,2}|pinnar|bullar|block)?`), ["fisk"]],
  [wholeName("tonfisk i (?:vatten|olja)|räk(?:a|or)|kräft(?:a|or|stjärtar)|musslor|blåmusslor|krabba|bläckfisk|skaldjur|sardeller|sardellfiléer|ansjovis|kaviar|löjrom|scampi|hälleflundra|gravlax|stenbitsrom"), ["fisk"]],
  [wholeName(`(?:hel )?kyckling(?:(?:bröst|lår|inner)?${cuts}?|klubb(?:a|or)|ben|ving(?:e|ar)|lår(?: med ben)?|bröst)`), ["kyckling"]],
  [wholeName(`(?:nöt|kalv|ox)${cuts}|oxsvans|högrev(?:s${cuts}| i (?:gryt)?bitar)?|märgpip(?:a|or)|entrec[oô]te|(?:löv|rygg|flank|ut|rost|ryggs)?biff|(?:löv|rygg|ut)biffar|rostbiff|flankstek|grytbitar av (?:nöt(?:kött)?|högrev)|fransyska|pastrami`), ["nöt"]],
  [wholeName(`fläsk${cuts}|(?:rimmat )?(?:sid|stek)?fläsk|karré|kassler|bacon(?:skivor|tärningar)?|pancetta|prosciutto|parmaskinka|serranoskinka|skinka|julskinka|revbensspjäll|chorizo|salsiccia|grytbitar av fläsk(?:kött)?`), ["fläsk"]],
  [wholeName("blandfärs|falukorv"), ["nöt", "fläsk"]],
  [wholeName(`(?:lamm|ren|älg|vilt|rådjurs|hjort|vildsvins)${cuts}|lammracks?|lammlägg`), ["annat"]],
];

/** Made with an animal, or often so. */
const stock = /(?<!grönsaks|svamp)(?:fond|buljong)(?:tärning(?:ar)?)?$|^(?:fisk|ostron|worcestershire|grädd|curry)sås$|currypasta$|^worcestershire$|^gelatin(?:blad)?$|^dashi$/u;
const plantBased = /^(?:vegansk|vegetarisk)[at]? |^(?:vego|soja|quorn|växt)(?:färs|korv|filé|filéer|bitar|bullar|burgare)$/u;

function known(ware: Ware): Contents {
  const { name } = ware;
  if (plantBased.test(name)) return "plain";
  const [, types] = animals.find(([names]) => names.test(name)) ?? [];
  if (types) return types;
  if (stock.test(name)) return "stock";
  return isPlain(ware) ? "plain" : "unknown";
}

/** Says nothing about what a ware is made of. A closed list, since "baconlindad" and "köttfri" look the same as "grillad" and "glutenfri". */
const details = words(
  "gul gula röd röda vit vita grön gröna svart svarta färsk färskt färska torkad torkat torkade fryst frysta djupfryst djupfrysta mogen moget mogna hel hela kokt kokta nykokt nykokta hårdkokt hårdkokta stekt stekta rökt rökta varmrökt kallrökt gravad gravade " +
    "grillad grillade rostad rostat rostade panerad panerade strimlad strimlat strimlade tärnad tärnade skivad skivade hackad hackade skalad skalade handskalade riven rivet rivna krossad krossade passerade malen malet mald malda nymalen nymald " +
    "naturell naturella ekologisk ekologiska glutenfri glutenfria laktosfri saltad saltade osaltad osaltat kallpressad mörk mörkt torr torrt light ljus ljust flytande benfri benfritt benfria turkisk grekisk kinesisk japansk fransk fast fasta",
);
export const isDetail = (word: string) => details.has(word) || /[\d%]/u.test(word);
/** "malen kummin", "standardmjölk 3 %" and "kotletter med ben" are the same ware without the rest. */
const withoutDetails = ({ name }: Ware): Ware => ({ name: name.replace(/ med (?:ben|skinn|svål)$/u, "").split(" ").filter((word) => !isDetail(word)).join(" ") });

export function contentsOf(ware: Ware): Contents {
  const contents = known(ware);
  return contents === "unknown" ? known(withoutDetails(ware)) : contents;
}
