export const familyUrl = `${import.meta.env.BASE_URL}familj`;
const inviteUrl = `${import.meta.env.BASE_URL}inbjudan`;

/** For someone who gets a household of their own. */
const newHouseholdUrl = `${import.meta.env.BASE_URL}nytt-hushall`;

/** The code is after "#", which the browser keeps to itself. GitHub never gets it. */
const linkTo = (url: string) => (code: string) => `${location.origin}${url}#${code}`;
export const inviteLink = linkTo(inviteUrl);
export const newHouseholdLink = linkTo(newHouseholdUrl);

/** From the link that opened the app. undefined when it was opened in another way. */
const codeAt = (url: string) => (location.pathname === url ? location.hash.slice(1) : undefined);
export const invitedWith = () => codeAt(inviteUrl);
export const invitedToStartWith = () => codeAt(newHouseholdUrl);
