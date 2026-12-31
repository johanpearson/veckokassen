export const wareSampleTexts = {
  label: "Varor som ni skriver in",
  hint: "Det som inte känns igen läggs inte till, och då syns ett fel. Här är det alltid så.",
  example: "t.ex. purjo",
  add: "Lägg till",
  remove: (name: string) => `Ta bort ${name.toLowerCase()}`,
  name: (name: string) => name,
  problem: "Appen känner inte igen varan.",
  wares: ["Purjo", "Grädde"],
};
