import type { AboutListProps } from "./AboutList";
import { listsTexts } from "./lists.texts";
import { shoppingTexts } from "./shopping.texts";

/** What the person needs to know about a list besides Mat. It is fetched together with the week's list, but can be known without it. */
export const AboutOwnList = ({ list, isDone, outcome, hasNetwork }: Omit<AboutListProps, "week">) => (
  <>
    {outcome === "unreachable" && <p role="alert">{shoppingTexts.saved(list, hasNetwork)}</p>}
    {isDone && <p>{listsTexts.empty}</p>}
  </>
);
