export const welcomeTexts = {
  title: (household: string) => `Välkommen till ${household}`,
  intro: "Det här delar ni. Ändrar du något ser de andra det också.",
  shared: [
    { title: "Veckans middagar", text: "Vem som helst av er kan planera och byta rätter." },
    { title: "Recepten", text: "Det en sparar kan alla laga." },
    { title: "Inköpslistan", text: "Ni ser direkt när någon bockar av en vara." },
    { title: "Allergier och ogillat", text: "Vi föreslår inte recept med det som någon har valt bort." },
  ],
  name: "Vad heter du?",
  nameHint: "Namnet syns för hushållet. Du kan ändra det under Min profil.",
  next: "Fortsätt",
  skip: "Hoppa över",
  homeScreen: {
    title: "Lägg appen på hemskärmen",
    intro: "Då öppnas den som en vanlig app.",
    phone: "Din mobil",
    phones: {
      iphone: {
        name: "iPhone",
        steps: ["Öppna den här sidan i Safari.", "Tryck på Dela, rutan med en pil uppåt. Syns den inte, tryck först på de tre prickarna.", "Välj Lägg till på hemskärmen och sedan Lägg till.", "Öppna appen från hemskärmen. Du behöver logga in en gång till."],
        why: "På iPhone krävs det för att få notiser.",
      },
      android: {
        name: "Android",
        steps: ["Öppna den här sidan i Chrome.", "Tryck på de tre prickarna uppe till höger.", "Välj Lägg till på startskärmen och sedan Installera.", "Öppna appen från startskärmen."],
        why: "Då kan du också dela recept till appen från andra appar.",
      },
    },
  },
} as const;
