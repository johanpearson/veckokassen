import { planTexts } from "../plan/plan.texts";
import type { Member } from "./family";
import type { Refusal } from "./join";
import { newHouseholdTexts } from "./new-household.texts";

const list = new Intl.ListFormat("sv");

/** "31 december" */
const day = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long" });

export const familyTexts = {
  title: "Vårt hushåll",
  usual: "Standardval",
  stores: "Våra butiker",
  version: `Version ${import.meta.env.VITE_COMMIT}`,
  loading: "Hämtar hushållet.",
  unreachable: "Vi når inte hushållet. Kontrollera nätet och försök igen.",
  members: "Medlemmar",
  /** The number is for those without a name. The address is never shown, since nobody has checked that it is theirs. */
  member: ({ name, ageGroup }: Member, number: number) => name ?? (ageGroup === "adult" ? `Vuxen ${number}` : `Barn, ${planTexts.ages[ageGroup]}`),
  about: ({ accountId, isOwner }: Member, me: string | undefined) => {
    if (accountId === null) return "Inget konto";
    if (accountId === me) return isOwner ? "Du, ägare" : "Du";
    return isOwner ? "Ägare" : "";
  },
  /** "Alex, Sam och ett barn" */
  everyone(members: readonly Member[]) {
    const isShown = ({ name, ageGroup }: Member) => name !== null || ageGroup === "adult";
    const names = members.flatMap((member, index) => (isShown(member) ? [familyTexts.member(member, index + 1)] : []));
    const children = members.length - names.length;
    return list.format([...names, ...(children > 0 ? [children === 1 ? "ett barn" : `${children} barn`] : [])]);
  },
  planning: "Planering och butiker",
  account: "Hushåll och konto",
  rename: "Byt namn på hushållet",
  save: "Spara",
  renamed: (name: string) => `Hushållet heter ${name} nu.`,
  notRenamed: "Namnet sparades inte. Kontrollera nätet och försök igen.",
  invitesTitle: "Bjud in någon",
  explanation: "Den du bjuder in ser och ändrar samma recept, vecka och inköpslista som du. Varje inbjudan gäller för en person.",
  invites: "Inbjudningar som gäller",
  until: ({ expiresAt }: { readonly expiresAt: string }) => `Gäller till ${day.format(new Date(expiresAt))}.`,
  codeIsGone: "Koden visas bara när inbjudan är ny. Behöver du den igen kan du återkalla den här och bjuda in på nytt.",
  invite: "Bjud in",
  share: "Dela länken",
  revoke: "Återkalla",
  message: (link: string, code: string) => `Gå med i vårt hushåll i Veckokassen: ${link}\nHar du redan appen kan du skriva koden där: ${code}`,
  statuses: {
    busy: "",
    created: "Inbjudan är skapad. Dela länken eller läs upp koden.",
    shared: "",
    closed: "",
    copied: "Länken och koden är kopierade. Klistra in dem i en chatt.",
    revoked: "Inbjudan är återkallad.",
  },
  problems: {
    notCreated: "Inbjudan skapades inte. Kontrollera nätet och försök igen.",
    notCopied: "Länken gick inte att kopiera. Läs upp koden i stället.",
    alreadyUsed: "Inbjudan hann användas, så den gick inte att återkalla.",
    notRevoked: "Inbjudan återkallades inte. Kontrollera nätet och försök igen.",
  },
  code: "Kod",
  join: "Gå med i hushållet",
  refusals: {
    noName: newHouseholdTexts.noName,
    empty: "Skriv koden som du har fått.",
    unknown: "Koden stämmer inte. Kontrollera den och försök igen.",
    used: "Inbjudan är redan använd. Be om en ny.",
    revoked: "Inbjudan är återkallad. Be om en ny.",
    expired: "Inbjudan är för gammal. Be om en ny.",
    too_many_tries: "Det blev för många försök. Vänta en timme och försök igen.",
    has_household: "Ditt konto har redan ett hushåll, så koden användes inte. Tryck på Försök igen för att öppna det.",
    unreachable: "Vi når inte servern. Kontrollera nätet och försök igen.",
  } satisfies Record<Refusal, string>,
  invited: {
    title: "Inbjudan",
    signIn: "Du är inbjuden till ett hushåll. Skapa ett konto eller logga in, så kommer du tillbaka till inbjudan.",
    hasHousehold: "Du har redan ett hushåll",
    explanation: "Ett konto kan bara vara med i ett hushåll.",
    toHome: "Till Hem",
  },
};
