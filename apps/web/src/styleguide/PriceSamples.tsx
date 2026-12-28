import { Badge } from "../components/Badge";
import { Price } from "../components/Price";
import { priceSampleTexts as texts } from "./component-samples.texts";

export const PriceSamples = () => (
  <>
    <div className="badge-samples">
      {texts.badges.map(({ tone, text }) => (
        <Badge key={text} tone={tone}>
          {text}
        </Badge>
      ))}
    </div>
    <ul className="styleguide-card price-samples">
      {texts.prices.map(({ about, kind, kronor }) => (
        <li key={kind}>
          {about}
          <Price kind={kind} kronor={kronor} />
        </li>
      ))}
    </ul>
  </>
);
