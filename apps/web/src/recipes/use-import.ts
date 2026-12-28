import { useEffect, useRef, useState } from "react";
import { recall, remember } from "../navigation/memory";
import { goTo } from "../navigation/navigation";
import { type ImportedRecipe, type ImportError, importRecipe } from "./import-recipe";
import { recipesUrl } from "./recipes-url";

/** A link from another app, or "" when what was shared had none. */
export interface Shared {
  shared: string;
}

type ImportStatus = ImportError | "fetching" | "noLink";

function firstStatus(shared: string | undefined): ImportStatus | undefined {
  if (shared === undefined) return undefined;
  return shared ? "fetching" : "noLink";
}

/** The page was never asked, so keep the shared link until the person has signed in, joined a household or got a network. */
const canWorkLater = new Set<ImportError>(["signedOut", "noHousehold", "serverUnreachable"]);

/** Fetches recipes from links, first of all the one that another app shared, and opens the review of them. */
export function useImport() {
  const [shared] = useState(() => recall<Shared>().shared);
  const [status, setStatus] = useState(() => firstStatus(shared));
  const isLeft = useRef(false);

  const receive = (result: ImportedRecipe | ImportError) => {
    // The person can have opened something else while the page was fetched.
    if (isLeft.current) return;
    if (typeof result !== "string" || !canWorkLater.has(result)) remember({ shared: undefined });
    if (typeof result === "string") setStatus(result);
    else goTo({ path: `${recipesUrl}/granska`, memory: { imported: result } });
  };

  useEffect(() => {
    isLeft.current = false;
    if (shared) void importRecipe(shared).then(receive);
    else remember({ shared: undefined });
    return () => void (isLeft.current = true);
  }, [shared]);

  const fetchLink = (link: string) => {
    setStatus("fetching");
    void importRecipe(link).then(receive);
  };
  return { shared, status, fetchLink };
}
