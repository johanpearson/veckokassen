/** The link in what Android shares, see share_target in the manifest. Browsers often put it in the text. "" when there is none. */
export function sharedLink(search: string): string {
  const shared = new URLSearchParams(search);
  const words = ["url", "text", "title"].map((name) => shared.get(name)).join(" ");
  // Without the full stop or bracket of the sentence around it.
  return /https?:\/\/\S*[^\s.,:;!?()"'”»]/iu.exec(words)?.[0] ?? "";
}
