export const useUpTexts = {
  label: "Behöver ätas upp",
  hint: "Skriv det ni har öppnat eller som snart blir gammalt. Appen försöker hitta en rätt till varje vara, tidigt i veckan.",
  example: "t.ex. purjo",
  add: "Lägg till",
  remove: (name: string) => `Ta bort ${name}`,
  name: (name: string) => name.charAt(0).toUpperCase() + name.slice(1),
  unknown: (text: string) => `Appen känner inte igen "${text}". Skriv en råvara i taget, till exempel purjo eller grädde.`,
  full: "Högst fem varor. Ta bort en för att lägga till en annan.",
};
