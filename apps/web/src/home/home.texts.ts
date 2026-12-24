export const homeTexts = {
  ourRecipes: "Våra recept",
  check: "Stickprov",
  title: "Veckans val",
  notBuiltYet: "Tryck på Hitta recept och välj veckans middagar. Hur många ni är och hur ofta ni vill ha till exempel fisk går inte att ställa in än.",
  loading: "Hämtar hushållet.",
  unreachable: "Vi når inte hushållet. Kontrollera nätet och försök igen.",
  household: (people: number) => `Ditt hushåll: ${people} ${people === 1 ? "person" : "personer"}`,
  version: (commit: string) => `Version ${commit}`,
  findRecipes: "Hitta recept",
};
