export const homeTexts = {
  ourRecipes: "Våra recept",
  title: "Veckans val",
  notBuiltYet: "Här väljer du snart veckans middagar. Hitta recept och Våra recept går inte att använda än.",
  loading: "Hämtar hushållet.",
  unreachable: "Vi når inte hushållet. Kontrollera nätet och försök igen.",
  household: (people: number) => `Ditt hushåll: ${people} ${people === 1 ? "person" : "personer"}`,
  version: (commit: string) => `Version ${commit}`,
  findRecipes: "Hitta recept",
};
