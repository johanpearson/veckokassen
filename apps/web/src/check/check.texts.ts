import type { resultOf } from "./result";
import { fewestImported } from "./sample";

type Result = ReturnType<typeof resultOf>;

export const checkTexts = {
  title: "Stickprov",
  link: "Stickprov",
  home: "Till startsidan",
  back: "Tillbaka till Stickprov",
  intro: "Jämför hur appen har tolkat ingredienserna med hur de står i receptet. Minst 95 procent av raderna ska vara rätt i båda grupperna.",
  loading: "Hämtar recepten.",
  unreachable: "Vi når inte recepten. Kontrollera nätet och försök igen.",
  missing: "Receptet är inte med i stickprovet.",
  groups: { imported: "Från nätet", starter: "Startpaketet" },
  none: "Inga än.",
  moreImported: (count: number) => (count < fewestImported ? `Hämta minst ${fewestImported - count} recept till från olika sajter.` : undefined),
  done: ({ done, recipes }: Result) => `${done} av ${recipes} granskade`,
  result: ({ percent, wrong, unsure }: Result) => `${percent} % rätt, ${wrong} fel utan märkning, ${unsure} ${unsure === 1 ? "osäker rad" : "osäkra rader"}`,
  wrongRows: "Fel utan märkning",
  isChecked: "Granskat",
  explanation: "Överst står raden som i receptet, under den appens tolkning. Markera de rader som är fel.",
  wrong: "Fel",
  unsure: "Osäker",
  note: (notes: readonly string[]) => `Kommentar: ${notes.join(", ")}`,
  allRight: "Allt är rätt",
  restIsRight: "Spara, resten är rätt",
  saving: "Sparar.",
  failed: "Granskningen sparades inte. Kontrollera nätet och försök igen.",
};
