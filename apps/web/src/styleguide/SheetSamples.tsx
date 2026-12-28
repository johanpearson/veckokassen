import { BusySheetSample } from "./BusySheetSample";
import { sheetSampleTexts as texts } from "./component-samples.texts";
import { RowsSheetSample } from "./RowsSheetSample";

export const SheetSamples = () => (
  <>
    <p>{texts.intro}</p>
    <RowsSheetSample button={texts.short} title={texts.shortTitle} names={texts.choices} />
    <RowsSheetSample button={texts.long} title={texts.longTitle} names={texts.wares} />
    <BusySheetSample />
  </>
);
