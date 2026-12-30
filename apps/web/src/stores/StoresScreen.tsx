import { PlainPage } from "../design/PlainPage";
import { familyUrl } from "../family/family-url";
import { Tabs } from "../navigation/Tabs";
import { StorePicker } from "./StorePicker";
import { storesTexts } from "./stores.texts";

export const StoresScreen = () => (
  <PlainPage title={storesTexts.title} back={{ href: familyUrl, name: storesTexts.family }} tabs={<Tabs shown="family" />}>
    <p>{storesTexts.intro}</p>
    <StorePicker />
  </PlainPage>
);
