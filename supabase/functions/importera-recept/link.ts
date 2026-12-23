/** A link we may open: https, a full name, the usual port and no sign-in. undefined for everything else. */
export function readLink(link: string, base?: URL): URL | undefined {
  if (!URL.canParse(link, base)) return undefined;
  const url = new URL(link, base);
  url.hash = "";
  // URL has already turned every way to write an IPv4 address into four numbers, and IPv6 has brackets.
  const isName = /^[^[]*\.[^.]*[a-z][^.]*$/.test(url.hostname);
  // Anything more, like a port or a password, makes the origin and the address differ.
  const isPlain = url.href === `https://${url.hostname}${url.pathname}${url.search}`;
  return isName && isPlain ? url : undefined;
}
