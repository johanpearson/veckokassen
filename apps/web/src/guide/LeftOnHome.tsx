import { useEffect, useState } from "react";
import { useHasStorePrices } from "../account/store-prices";
import { whenShown } from "../navigation/when-shown";
import { type GuideAnswers, leftToAnswer } from "./guide-answers";
import { LeftList } from "./LeftList";
import { loadAnswers } from "./load-answers";

/** What was skipped in the guide. Nothing for a household from before it. */
export function LeftOnHome() {
  const hasStorePrices = useHasStorePrices();
  const [answers, setAnswers] = useState<GuideAnswers>();
  useEffect(() => whenShown(() => void loadAnswers().then((loaded) => loaded && setAnswers(loaded))), []);
  const left = answers ? leftToAnswer(answers, hasStorePrices) : [];
  if (!answers || left.length === 0) return null;
  return <LeftList left={left} onClosed={() => setAnswers({ ...answers, guide: "closed" })} />;
}
