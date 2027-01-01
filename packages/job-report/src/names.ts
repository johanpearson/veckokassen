/** The jobs that ci.yml runs before check, by their ids there. */
export const names = { code: "kodkontrollerna", database: "databastesterna", web: "webbtesterna", webkit: "webbtesterna i WebKit" };

export const sentenceStart = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
