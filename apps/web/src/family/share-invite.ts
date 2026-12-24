import { inviteLink } from "./family-url";
import { familyTexts } from "./family.texts";

const isClosed = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

/** Opens the phone's own sharing. Copies instead where there is none, as on most computers. */
export async function shareInvite(code: string): Promise<"shared" | "closed" | "copied" | "notCopied"> {
  const text = familyTexts.message(inviteLink(code), code);
  try {
    // Not in every browser, whatever the type says.
    if ("share" in navigator) {
      await navigator.share({ text });
      return "shared";
    }
  } catch (error) {
    if (isClosed(error)) return "closed";
  }
  return navigator.clipboard.writeText(text).then(() => "copied", () => "notCopied");
}
