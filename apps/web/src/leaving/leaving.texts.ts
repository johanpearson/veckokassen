const cannotBeUndone = "Det går inte att ångra.";
const theHousehold = "Du är ensam i hushållet, så även det raderas, med alla recept, veckor och listor.";
const cancel = "Avbryt";

export const leavingTexts = {
  open: "Lämna hushållet eller radera kontot",
  title: "Lämna eller radera",
  ways: {
    leave: { name: "Lämna hushållet", about: "Du kan gå med i ett annat" },
    delete: { name: "Radera mitt konto", about: "Går inte att ångra" },
  },
  owner: "Du är ägare. Gör först någon annan till ägare, sedan kan du lämna hushållet eller radera kontot.",
  chooseOwner: "Välj ny ägare",
  statuses: {
    busy: "",
    changed: "Hushållet har ändrats. Läs igen innan du bestämmer dig.",
    offline: "Du är utan nät, så inget har hänt. Försök igen när nätet är tillbaka.",
    unsure: "Vi fick inget svar, så det kan ändå vara gjort. Försök igen.",
    signedOut: "Inget har hänt, för inloggningen har gått ut. Logga ut, logga in och försök igen.",
  },
  questions: {
    leave: {
      question: "Lämna hushållet?",
      explanation: "Du ser inte längre hushållets recept, veckor och listor. De andra har dem kvar. Inbjudningar som ingen har använt slutar gälla.",
      confirm: "Lämna hushållet",
      cancel,
    },
    leaveAlone: { question: "Lämna och radera hushållet?", explanation: `${theHousehold} Ditt konto finns kvar. ${cannotBeUndone}`, confirm: "Lämna och radera", cancel },
    delete: {
      question: "Radera ditt konto?",
      explanation: `Din e-postadress, ditt namn och ditt lösenord raderas. Hushållet har kvar recept, veckor och listor. ${cannotBeUndone}`,
      confirm: "Radera",
      cancel,
    },
    deleteAlone: { question: "Radera kontot och hushållet?", explanation: `Din e-postadress, ditt namn och ditt lösenord raderas. ${theHousehold} ${cannotBeUndone}`, confirm: "Radera", cancel },
    deleteWithoutHousehold: { question: "Radera ditt konto?", explanation: `Din e-postadress och ditt lösenord raderas. ${cannotBeUndone}`, confirm: "Radera", cancel },
  },
};
