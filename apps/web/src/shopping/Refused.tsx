import { shoppingTexts } from "./shopping.texts";
import type { Outcome } from "./sync-list";

export const Refused = ({ outcome }: { outcome: Outcome | undefined }) => outcome === "refused" && <p role="alert">{shoppingTexts.refused}</p>;
