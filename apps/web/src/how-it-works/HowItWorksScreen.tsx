import { useHasStorePrices } from "../account/store-prices";
import { Group } from "../design/Group";
import { PlainPage } from "../design/PlainPage";
import { Tabs } from "../navigation/Tabs";
import { profileUrl } from "../profile/profile-url";
import { profileTexts } from "../profile/profile.texts";
import "./HowItWorks.css";
import { howItWorksTexts } from "./how-it-works.texts";

export function HowItWorksScreen() {
  return (
    <PlainPage title={howItWorksTexts.title} back={{ href: profileUrl, name: profileTexts.title }} tabs={<Tabs shown="family" />}>
      {howItWorksTexts.parts(useHasStorePrices()).map(({ title, texts }) => (
        <Group key={title} title={title} look="form-card">
          <div className="how-it-works">
            {texts.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </Group>
      ))}
    </PlainPage>
  );
}
