import { useEffect, useRef, useState } from "react";
import { recall, remember } from "../navigation/memory";
import { goTo } from "../navigation/navigation";
import { type ImportedRecipe, type ImportError, importRecipe } from "./import-recipe";
import { recipesUrl } from "./recipes-url";

/** A link from another app, or "" when what was shared had none. */
interface Shared {
  shared: string;
}

export type ImportStatus = ImportError | "fetching" | "noLink";

function firstStatus(shared: string | undefined): ImportStatus | undefined {
  if (shared === undefined) return undefined;
  return shared ? "fetching" : "noLink";
}

/** Fetches recipes from links, first of all the one that another app shared, and opens the review of them. */
export function useImport() {
  const [shared] = useState(() => recall<Shared>().shared);
  const [status, setStatus] = useState(() => firstStatus(shared));
  const isLeft = useRef(false);

  const receive = (link: string, result: ImportedRecipe | ImportError) => {
    // The sign-in had run out. Try again when the person has signed in.
    if (result === "signedOut") remember({ shared: link });
    if (typeof result === "string") return setStatus(result);
    // The person can have opened something else while the page was fetched.
    if (!isLeft.current) goTo({ path: `${recipesUrl}/granska`, memory: { imported: result } });
  };

  useEffect(() => {
    isLeft.current = false;
    // Not from the state above, so that coming back here does not fetch it again.
    const link = recall<Shared>().shared;
    remember({ shared: undefined });
    if (link) void importRecipe(link).then((result) => receive(link, result));
    return () => void (isLeft.current = true);
  }, []);

  const fetchLink = (link: string) => {
    setStatus("fetching");
    void importRecipe(link).then((result) => receive(link, result));
  };
  return { shared, status, fetchLink };
}
