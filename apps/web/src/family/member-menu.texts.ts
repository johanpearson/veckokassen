interface Named {
  readonly name: string;
}

export const memberMenuTexts = {
  open: ({ name }: Named) => `Mer för ${name}`,
  makeOwner: "Gör till ägare",
  removeMember: "Ta bort ur hushållet",
  question: {
    makeOwner: ({ name }: Named) => `Göra ${name} till ägare?`,
    removeMember: ({ name }: Named) => `Ta bort ${name} ur hushållet?`,
  },
  explanation: {
    makeOwner: ({ name }: Named) => `Då är det ${name} och inte du som kan ta bort någon ur hushållet.`,
    removeMember: ({ name }: Named) => `${name} ser inte längre era recept, veckor och listor. Inbjudningar som ingen har använt slutar gälla.`,
  },
  confirm: { makeOwner: "Gör till ägare", removeMember: "Ta bort" },
  cancel: "Avbryt",
  statuses: { busy: "", notDone: "Det gick inte. Kontrollera nätet och försök igen." },
  done: {
    makeOwner: ({ name }: Named) => `${name} är ägare nu.`,
    removeMember: ({ name }: Named) => `${name} är borttagen ur hushållet.`,
  },
};
