import type { untoldOn } from "../shopping/untold";

interface Named {
  readonly text: string;
}
type Changes = Readonly<Record<keyof ReturnType<typeof untoldOn>, readonly Named[]>>;

/** The same as in supabase/functions/meddela-listan/question.ts. */
export const longestNotice = 300;

const names = new Intl.ListFormat("sv-SE");
const part = (title: string, wares: readonly Named[]) => wares.length > 0 && `${title}: ${wares.map(({ text }) => text).join(", ")}.`;

/** With the first changes, and how many more there are. */
function noticeWith(count: number, { added, removed }: Changes): string {
  const left = added.length + removed.length - count;
  const more = left > 0 && `Och ${left} ${left === 1 ? "ändring" : "ändringar"} till.`;
  return [part("Nytt", added.slice(0, count)), part("Borttaget", removed.slice(0, Math.max(0, count - added.length))), more].filter(Boolean).join(" ");
}

export const tellTexts = {
  tell: "Meddela",
  title: "Meddela hushållet",
  who: "Vem ska få veta?",
  everyone: "Alla",
  hearsNot: "Har inte notiser om listan påslagna",
  nobodyHears: "Ingen av de andra har notiser om listan påslagna, så det går inte att skicka. Var och en slår på dem i Min profil.",
  what: "Vad har ändrats?",
  send: "Skicka",
  sending: "Skickar.",
  /** As many of the changes as there is room for, and without any the person can still tell that something is new, as a changed recipe. A ware is at most 200 characters, so there is always room for one. */
  notice(changes: Changes): string {
    let count = changes.added.length + changes.removed.length;
    if (count === 0) return "Inköpslistan är uppdaterad.";
    while (noticeWith(count, changes).length > longestNotice) count -= 1;
    return noticeWith(count, changes);
  },
  told: (reached: readonly string[], missed: readonly string[]) => `Notisen gick till ${names.format(reached)}.${missed.length > 0 ? ` ${names.format(missed)} fick den inte.` : ""}`,
  problems: {
    noText: "Skriv vad som har ändrats.",
    offline: "Du är utan nät, så notisen skickades inte. Försök igen när nätet är tillbaka.",
    unreachable: "Vi når inte servern, så notisen skickades inte. Försök igen om en stund.",
    tooMany: "Hushållet har skickat 10 notiser den senaste timmen. Vänta en stund och försök igen.",
    failed: "Notisen gick inte fram till någon. Försök igen om en stund.",
    unsure: "Vi fick inget svar, så vi vet inte om notisen gick fram.",
  },
};
