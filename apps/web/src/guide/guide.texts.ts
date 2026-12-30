import { storeName } from "@veckokassen/price-sources";
import { exclusionsTexts } from "../exclusions/exclusions.texts";
import { recipesTexts } from "../recipes/recipes.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { storesTexts } from "../stores/stores.texts";
import { type GuideAnswers, hasAnsweredAllergies } from "./guide-answers";

const list = new Intl.ListFormat("sv-SE");

/** "Inga allergier. Ni gillar inte koriander." */
function excluded(answers: GuideAnswers): string {
  const { exclusions } = answers;
  const allergies = exclusions.flatMap((ware) => (ware.kind === "allergy" ? [ware.name] : []));
  const dislikes = exclusions.flatMap((ware) => (ware.kind === "dislike" ? [ware.name] : []));
  if (allergies.length > 0) return `${exclusionsTexts.summary({ allergies, dislikes })}. Läs ändå alltid originalreceptet och förpackningen.`;
  const aboutAllergies = hasAnsweredAllergies(answers) ? "Inga allergier." : "Ni har inte svarat om allergier.";
  return dislikes.length > 0 ? `${aboutAllergies} Ni gillar inte ${list.format(dislikes)}.` : aboutAllergies;
}

export const guideTexts = {
  back: "Tillbaka",
  step: (number: number) => `Steg ${number} av 4`,
  next: "Nästa",
  done: "Klar",
  skip: "Hoppa över",
  notSaved: "Det gick inte att spara. Kontrollera nätet och försök igen.",
  household: {
    title: "Vilka är ni?",
    intro: "Så räknar vi ut portioner och hur många recept ni behöver.",
    later: "Allt går att ändra senare under Hushåll, Standardval.",
  },
  exclusions: {
    title: "Vad äter ni inte?",
    intro: "Vi föreslår inte recept med det ni väljer här.",
    none: "Vi har inga allergier",
    later: "Svara senare",
    noAnswer: "Välj era allergier eller Vi har inga allergier. Vet ni inte än, tryck på Svara senare.",
    home: "Hem",
  },
  recipes: {
    title: "Vad brukar ni laga?",
    intro: "Klistra in länkar till rätter ni gillar, en i taget. De får ett hjärta och föreslås oftare.",
    status: {
      ...recipesTexts.errors,
      noLink: recipesTexts.noLink,
      fetching: recipesTexts.fetching,
      noRecipe: "Vi hittade inget recept på sidan. Prova en annan länk. Du kan skriva in receptet själv sedan, under Recept.",
    },
    list: "Sparade recept",
    saved: (count: number) => `${count} recept ${count === 1 ? "sparat" : "sparade"}.`,
    remove: ({ title }: Pick<SavedRecipe, "title">) => `Ta bort ${title}`,
    removed: ({ title }: Pick<SavedRecipe, "title">) => `${title} är borttaget.`,
  },
  stores: {
    title: "Var handlar ni?",
    intro: "Välj den butik ni oftast handlar i. Fler kan ni lägga till senare.",
    wait: "Det kan ta några dagar innan butikens priser syns. Tills dess visar vi uppskattade priser, märkta med ca.",
  },
  estimated: {
    title: storesTexts.estimated,
    intro: "Listan räknar ihop ungefär vad maten kostar.",
    examples: [
      { ware: "Kycklingfilé 900 g", kind: "estimated", kronor: 110 },
      { ware: "Mjölk 1 l", kind: "corrected", kronor: 14 },
    ],
    about: ["ca betyder att det är vårt uppskattade pris.", "Rättar ni ett pris på listan använder vi ert nästa gång. Då står det Ert pris i stället."],
    turnOn: "Den som driver appen kan slå på priser från era egna butiker.",
  },
  summary: {
    title: "Nu kan ni planera första veckan",
    intro: "Vi föreslår recept efter det ni har svarat.",
    household: "Så här brukar ni ha det",
    exclusions: exclusionsTexts.title,
    excluded,
    recipes: "Recept ni brukar laga",
    recipeCount: ({ recipes }: GuideAnswers) => (recipes.length === 0 ? "Inga än" : `${recipes.length} recept`),
    stores: "Butik",
    storeNames: ({ stores }: GuideAnswers) => stores.length === 0 ? "Ingen vald än" : `${list.format(stores.map(storeName))}. Priserna syns om några dagar.`,
    prices: "Priser",
    estimated: "Uppskattade",
    loading: "Hämtar era svar.",
    plan: "Planera första veckan",
    invite: "Bjud in familjen",
  },
  left: {
    title: "Kvar att fylla i",
    close: "Stäng listan",
    rows: {
      exclusions: { title: exclusionsTexts.title, text: "Ni har inte svarat. Vi döljer inga recept än." },
      recipes: { title: "Recept ni brukar laga", text: "Klistra in länkar till era favoriter." },
      stores: { title: "Butik", text: "Välj var ni handlar." },
    },
  },
} as const;
