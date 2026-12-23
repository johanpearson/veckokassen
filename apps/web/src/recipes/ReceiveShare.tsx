import { useEffect } from "react";
import { goTo } from "../navigation/navigation";
import { recipesUrl } from "./recipes-url";
import { sharedLink } from "./shared-link";

/** Android opens the app here. The address keeps the link until the person has signed in. */
export function ReceiveShare() {
  useEffect(() => goTo({ path: recipesUrl, memory: { shared: sharedLink(location.search) }, isReplacing: true }), []);
  return null;
}
