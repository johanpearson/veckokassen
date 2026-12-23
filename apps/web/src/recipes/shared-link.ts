/** The link in what Android shares, see share_target in the manifest. Browsers often put it in the text. "" when there is none. */
export function sharedLink(search: string): string {
  const shared = new URLSearchParams(search);
  const url = shared.get("url") ?? "";
  if (/^https?:/iu.test(url)) return url;
  const [link = ""] = /https?:\/\/\S+/iu.exec(`${shared.get("text")} ${shared.get("title")}`) ?? [];
  // Without the end of the sentence around it. "Gryta_(mat)" ends with a bracket of its own.
  return link.replace(link.includes("(") ? /[^\p{L}\p{N}/=)&#_-]+$/u : /[^\p{L}\p{N}/=&#_-]+$/u, "");
}
