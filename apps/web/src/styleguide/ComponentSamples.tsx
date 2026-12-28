import { useCallback, useState } from "react";
import { Toast } from "../components/Toast";
import type { LatestChange } from "../design/Latest";
import { CardSamples } from "./CardSamples";
import { CheckRowSamples } from "./CheckRowSamples";
import { ChoiceSamples } from "./ChoiceSamples";
import { cardSampleTexts, checkRowSampleTexts, choiceSampleTexts, dockSampleTexts, priceSampleTexts, sheetSampleTexts, toastSampleTexts } from "./component-samples.texts";
import { PriceSamples } from "./PriceSamples";
import { SheetSamples } from "./SheetSamples";
import { ToastSamples } from "./ToastSamples";

/** The components that the screens are built from, in each of their states. */
export function ComponentSamples() {
  const [latest, setLatest] = useState<LatestChange>();
  const [isBusy, setIsBusy] = useState(false);
  const close = useCallback(() => setLatest(undefined), []);
  const beBusy = (change: LatestChange) => {
    setLatest(change);
    setIsBusy(true);
    setTimeout(() => setIsBusy(false), 4000);
  };
  return (
    <>
      <h2>{dockSampleTexts.heading}</h2>
      <p>{dockSampleTexts.intro}</p>

      <h2>{sheetSampleTexts.heading}</h2>
      <SheetSamples />

      <h2>{checkRowSampleTexts.heading}</h2>
      <CheckRowSamples onChange={setLatest} />

      <h2>{choiceSampleTexts.heading}</h2>
      <ChoiceSamples />

      <h2>{priceSampleTexts.heading}</h2>
      <PriceSamples />

      <h2>{cardSampleTexts.heading}</h2>
      <CardSamples onChange={setLatest} />

      <h2>{toastSampleTexts.heading}</h2>
      <ToastSamples onChange={setLatest} onBusy={beBusy} />
      <Toast latest={latest} isBusy={isBusy} onClose={close} />
    </>
  );
}
