/** A link we may open: https, a full name, the usual port and no sign-in. undefined for everything else. */
export function readLink(link: string, base?: URL): URL | undefined {
  if (link.length > 2000 || !URL.canParse(link, base)) return undefined;
  const url = new URL(link, base);
  url.hash = "";
  // URL has already turned every way to write an IPv4 address into four numbers, and IPv6 has brackets.
  const isName = /^[^[]*\.[^.]*[a-z][^.]*$/.test(url.hostname);
  const isPlain = [url.protocol, url.port, url.username, url.password].join("") === "https:";
  return isName && isPlain ? url : undefined;
}
