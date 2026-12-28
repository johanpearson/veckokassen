import { isOwn } from "./is-own";
import { nutritionTexts } from "./nutrition.texts";
import type { SavedRecipe } from "./saved-recipes";
import { siteOf } from "./site-of";

export const recipesTexts = {
  title: "Våra recept",
  linkLabel: "Hittat något gott på nätet? Klistra in länken.",
  fetch: "Hämta",
  noLink: "Det du delade innehåller ingen länk. Öppna receptet i webbläsaren och dela sidan därifrån.",
  fetching: "Hämtar receptet.",
  saved: "Receptet är sparat. Hela hushållet ser det.",
  loading: "Hämtar recepten.",
  mayBeOld: "Vi når inte servern. Listan kan vara gammal.",
  unreachable: "Vi når inte recepten. Kontrollera nätet och försök igen.",
  empty: {
    all: "Här är det tomt än. Klistra in en länk högst upp eller skriv ett eget recept, så kan hela hushållet se det här.",
    web: "Inga recept från nätet än. Klistra in en länk högst upp.",
    own: "Inga egna recept än. Tryck på Skriv ett eget recept längst ner.",
  },
  tabs: { all: "Alla", web: "Från nätet", own: "Egna" },
  search: "Sök rätt eller ingrediens",
  noMatch: "Inget recept här matchar sökningen.",
  noTraitMatch: "Inget recept här matchar filtren.",
  noSearchAndTraitMatch: "Inget recept här matchar både sökningen och filtren.",
  clearTraits: "Ta bort filtren",
  from: (recipe: SavedRecipe) => {
    if (recipe.url) return siteOf(recipe.url);
    return isOwn(recipe) ? "Eget recept" : "Veckokassen";
  },
  /** "620 kcal/portion, exempel.se" */
  facts: (recipe: SavedRecipe) => [nutritionTexts.perPortion(recipe), recipesTexts.from(recipe)].filter(Boolean).join(", "),
  writeOwn: "Skriv ett eget recept",
  minutes: (minutes: number) => `${minutes} min`,
  servings: (servings: number) => `${servings.toLocaleString("sv-SE")} ${servings === 1 ? "portion" : "portioner"}`,
  errors: {
    signedOut: "Vi känner inte igen din inloggning. Gå till Hushåll, logga ut och logga in igen.",
    noHousehold: "Kontot hör inte till något hushåll. Be den som startade hushållet att lägga till dig.",
    invalidLink: "Länken går inte att använda. Kopiera hela adressen från sidan. Den ska börja med https://.",
    noRecipe: "Vi hittade inget recept på sidan. Prova en annan länk, eller tryck på Skriv ett eget recept längst ner.",
    pageUnreachable: "Sidan svarar inte. Kontrollera länken eller försök igen om en stund.",
    serverUnreachable: "Vi når inte servern. Kontrollera nätet och försök igen.",
  },
};
