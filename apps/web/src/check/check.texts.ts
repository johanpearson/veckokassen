import type { resultOf } from "./result";
import { fewestImported } from "./sample";

type Result = ReturnType<typeof resultOf>;

export const checkTexts = {
  title: "Stickprov",
  home: "Till startsidan",
  back: "Tillbaka till Stickprov",
  intro: "Jämför hur appen har tolkat ingredienserna med hur de står i receptet. Minst 95 procent av raderna ska vara rätt i båda grupperna.",
  trial: "Prova ReceptAPI",
  loading: "Hämtar recepten.",
  unreachable: "Vi når inte recepten. Kontrollera nätet och försök igen.",
  missing: "Receptet är inte med i stickprovet.",
  groups: { imported: "Från nätet", starter: "Startpaketet" },
  none: "Inga än.",
  imported: (recipes: number, sites: number) => `${recipes} recept från ${sites} ${sites === 1 ? "sajt" : "sajter"}. Det behövs minst ${fewestImported} recept från olika sajter.`,
  done: ({ done, recipes }: Result) => `${done} av ${recipes} granskade`,
  result: ({ percent, wrong, unsure }: Result) => `${percent} % rätt, ${wrong} fel utan märkning, ${unsure} ${unsure === 1 ? "osäker rad" : "osäkra rader"}`,
  verdict: ({ isEnough }: Result) => (isEnough ? "Allt är granskat, och minst 95 procent är rätt." : "Allt är granskat, men färre än 95 procent är rätt."),
  recipes: "Recept",
  unsureRows: "Osäkra rader",
  wrongRows: "Fel utan märkning",
  isChecked: "Granskat",
  checkAgain: "Granska igen",
  hasChanged: "Appen tolkar nu fler rader. Öppna recepten där det står Granska igen.",
  explanation: "Överst står raden som i receptet, under den appens tolkning. Markera de rader som är fel.",
  wrong: "Fel",
  unsure: "Osäker",
  note: (notes: readonly string[]) => `Kommentar: ${notes.join(", ")}`,
  allRight: "Allt är rätt",
  restIsRight: "Spara, resten är rätt",
  saving: "Sparar.",
  conflict: "Receptet är redan granskat. Ladda om sidan så ser du resultatet.",
  failed: "Granskningen sparades inte. Kontrollera nätet och försök igen.",
};
