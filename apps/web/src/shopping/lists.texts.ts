import type { OwnList } from "./own-list";

type Named = Pick<OwnList, "name">;

export const listsTexts = {
  lists: "Listor",
  mat: "Mat",
  newList: "Ny lista",
  name: "Vad ska listan heta?",
  example: "Till exempel Byggvaruhuset",
  noName: "Skriv vad listan ska heta.",
  make: "Skapa lista",
  moreFor: ({ name }: Named) => `Mer om listan ${name}`,
  rename: "Byt namn",
  save: "Spara",
  remove: "Ta bort listan",
  isRemoved: ({ name }: Named) => `Listan ${name} är borttagen`,
  confirmRemove: ({ name }: Named, count: number) => ({
    question: `Ta bort ${name}?`,
    explanation: `${count === 1 ? "1 vara" : `${count} varor`} försvinner för hela hushållet. Det går inte att ångra.`,
    confirm: "Ta bort listan",
    cancel: "Avbryt",
  }),
  empty: "Listan är tom. Skriv en vara längst ner.",
};
