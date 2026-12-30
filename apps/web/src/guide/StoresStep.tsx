import { useHasStorePrices } from "../account/store-prices";
import { Price } from "../components/Price";
import { Surface } from "../components/Surface";
import { StorePicker } from "../stores/StorePicker";
import { afterStoreChanges } from "../stores/use-stores";
import { guideTexts } from "./guide.texts";
import { StepFrame, type StepProps } from "./StepFrame";

const { stores, estimated } = guideTexts;

export function StoresStep(props: StepProps) {
  if (!useHasStorePrices()) return <EstimatedStep {...props} />;
  return (
    <StepFrame {...props} title={stores.title} intro={stores.intro} next={guideTexts.done} skip={guideTexts.skip} check={afterStoreChanges}>
      <StorePicker />
      <p className="support">{stores.wait}</p>
    </StepFrame>
  );
}

/** For a household without the stores' prices, where there is nothing to choose. */
const EstimatedStep = (props: StepProps) => (
  <StepFrame {...props} title={estimated.title} intro={estimated.intro} next={guideTexts.done}>
    <Surface look="milk" className="rows-card">
      <ul className="rows guide-prices">
        {estimated.examples.map(({ ware, kind, kronor }) => (
          <li key={ware}>
            {ware}
            <Price kind={kind} kronor={kronor} />
          </li>
        ))}
      </ul>
    </Surface>
    <Surface look="milk" className="form-card">
      {estimated.about.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </Surface>
    <p className="support">{estimated.turnOn}</p>
  </StepFrame>
);
