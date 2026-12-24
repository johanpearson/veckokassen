export const familyUrl = `${import.meta.env.BASE_URL}familj`;
export const inviteUrl = `${import.meta.env.BASE_URL}inbjudan`;

/** The code is after "#", which the browser keeps to itself. GitHub never gets it. */
export const inviteLink = (code: string) => `${location.origin}${inviteUrl}#${code}`;

/** From the link that opened the app. undefined when it was opened in another way. */
export const invitedWith = () => (location.pathname === inviteUrl ? location.hash.slice(1) : undefined);
